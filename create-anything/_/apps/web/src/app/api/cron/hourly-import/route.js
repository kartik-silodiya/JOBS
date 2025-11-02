import sql from "@/app/api/utils/sql";
import { parseJobXML } from "@/app/api/utils/xmlParser";

// Default job feed URLs for scheduled imports
const SCHEDULED_FEEDS = [
  "https://jobicy.com/?feed=job_feed",
  "https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time",
  "https://jobicy.com/?feed=job_feed&job_categories=design-multimedia",
  "https://jobicy.com/?feed=job_feed&job_categories=data-science",
  "https://jobicy.com/?feed=job_feed&job_categories=copywriting",
];

// POST - Run scheduled hourly import (called by cron job)
export async function POST(request) {
  try {
    const startTime = new Date();
    console.log(`Starting scheduled import at ${startTime.toISOString()}`);

    // Check if there are any currently processing imports
    const processingImports = await sql`
      SELECT COUNT(*) as count FROM import_logs 
      WHERE status = 'processing' AND started_at > NOW() - INTERVAL '2 hours'
    `;

    if (parseInt(processingImports[0].count) > 0) {
      console.log(
        "Skipping scheduled import - there are still processing imports",
      );
      return Response.json({
        success: true,
        message: "Skipped - imports already in progress",
        skipped: true,
      });
    }

    const results = [];

    // Process each scheduled feed
    for (const sourceUrl of SCHEDULED_FEEDS) {
      try {
        const result = await importJobsFromSource(sourceUrl);
        results.push(result);

        // Add a small delay between feeds to avoid overwhelming the external APIs
        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (error) {
        console.error(`Error importing from ${sourceUrl}:`, error);
        results.push({
          source_url: sourceUrl,
          success: false,
          error: error.message,
        });
      }
    }

    const endTime = new Date();
    const duration = endTime - startTime;

    // Calculate summary stats
    const totalResults = results.length;
    const successfulImports = results.filter((r) => r.success).length;
    const failedImports = results.filter((r) => !r.success).length;
    const totalJobsImported = results.reduce(
      (sum, r) => sum + (r.stats?.total_imported || 0),
      0,
    );

    console.log(`Scheduled import completed in ${duration}ms`);
    console.log(
      `Results: ${successfulImports} successful, ${failedImports} failed, ${totalJobsImported} jobs imported`,
    );

    return Response.json({
      success: true,
      message: `Scheduled import completed`,
      summary: {
        duration_ms: duration,
        total_feeds: totalResults,
        successful_imports: successfulImports,
        failed_imports: failedImports,
        total_jobs_imported: totalJobsImported,
      },
      results,
    });
  } catch (error) {
    console.error("Error in scheduled import:", error);
    return Response.json(
      {
        success: false,
        error: "Scheduled import failed",
        details: error.message,
      },
      { status: 500 },
    );
  }
}

// GET - Get scheduled import status and last run info
export async function GET(request) {
  try {
    // Get the last 5 scheduled imports
    const recentImports = await sql`
      SELECT * FROM import_logs 
      WHERE source_url IN (${SCHEDULED_FEEDS.join("', '")})
      ORDER BY started_at DESC 
      LIMIT 5
    `;

    // Get overall stats for scheduled imports
    const stats = await sql`
      SELECT 
        COUNT(*) as total_runs,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as successful_runs,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_runs,
        SUM(total_imported) as total_jobs_imported,
        MAX(started_at) as last_run
      FROM import_logs 
      WHERE source_url IN (${SCHEDULED_FEEDS.join("', '")})
      AND started_at > NOW() - INTERVAL '7 days'
    `;

    return Response.json({
      scheduled_feeds: SCHEDULED_FEEDS,
      recent_imports: recentImports,
      weekly_stats: stats[0] || {
        total_runs: 0,
        successful_runs: 0,
        failed_runs: 0,
        total_jobs_imported: 0,
        last_run: null,
      },
    });
  } catch (error) {
    console.error("Error getting scheduled import status:", error);
    return Response.json({ error: "Failed to get status" }, { status: 500 });
  }
}

// Import function (similar to the main import but optimized for scheduled runs)
async function importJobsFromSource(sourceUrl) {
  let importLog = null;

  try {
    // Create import log
    const logResult = await sql`
      INSERT INTO import_logs (source_url, status, started_at) 
      VALUES (${sourceUrl}, 'processing', CURRENT_TIMESTAMP) 
      RETURNING *
    `;
    importLog = logResult[0];

    // Fetch XML data from source with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000); // 45 second timeout

    const response = await fetch(sourceUrl, {
      headers: {
        "User-Agent": "Job Importer Cron Bot 1.0",
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const xmlData = await response.text();

    // Parse XML to extract job data
    const jobData = parseJobXML(xmlData);

    let totalFetched = jobData.length;
    let newJobs = 0;
    let updatedJobs = 0;
    let failedJobs = 0;

    // Process jobs in smaller batches for better performance
    const batchSize = 10;
    for (let i = 0; i < jobData.length; i += batchSize) {
      const batch = jobData.slice(i, i + batchSize);

      for (const job of batch) {
        try {
          const wasUpdated = await processJobQuickly(job, sourceUrl);
          if (wasUpdated === "new") {
            newJobs++;
          } else if (wasUpdated === "updated") {
            updatedJobs++;
          }
        } catch (jobError) {
          console.error(`Failed to process job ${job.external_id}:`, jobError);
          failedJobs++;
        }
      }

      // Small delay between batches
      if (i + batchSize < jobData.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    // Update import log with results
    const totalImported = newJobs + updatedJobs;
    await sql`
      UPDATE import_logs 
      SET 
        status = 'completed',
        completed_at = CURRENT_TIMESTAMP,
        total_fetched = ${totalFetched},
        total_imported = ${totalImported},
        new_jobs = ${newJobs},
        updated_jobs = ${updatedJobs},
        failed_jobs = ${failedJobs}
      WHERE id = ${importLog.id}
    `;

    return {
      source_url: sourceUrl,
      success: true,
      import_log_id: importLog.id,
      stats: {
        total_fetched: totalFetched,
        total_imported: totalImported,
        new_jobs: newJobs,
        updated_jobs: updatedJobs,
        failed_jobs: failedJobs,
      },
    };
  } catch (error) {
    console.error(`Scheduled import failed for ${sourceUrl}:`, error);

    // Update import log with error
    if (importLog) {
      await sql`
        UPDATE import_logs 
        SET 
          status = 'failed',
          completed_at = CURRENT_TIMESTAMP,
          error_message = ${error.message}
        WHERE id = ${importLog.id}
      `;
    }

    throw error;
  }
}

// Optimized job processing for scheduled imports
async function processJobQuickly(jobData, sourceUrl) {
  if (!jobData.external_id || !jobData.title) {
    throw new Error("Job missing required fields: external_id or title");
  }

  try {
    // Check if job already exists
    const existingJob = await sql`
      SELECT id, updated_at FROM jobs WHERE external_id = ${jobData.external_id}
    `;

    if (existingJob.length > 0) {
      // Update existing job
      await sql`
        UPDATE jobs 
        SET 
          title = ${jobData.title},
          company = ${jobData.company},
          location = ${jobData.location},
          job_type = ${jobData.job_type},
          category = ${jobData.category},
          description = ${jobData.description},
          url = ${jobData.url},
          posted_date = ${jobData.posted_date},
          source_url = ${sourceUrl},
          updated_at = CURRENT_TIMESTAMP
        WHERE external_id = ${jobData.external_id}
      `;
      return "updated";
    } else {
      // Insert new job
      await sql`
        INSERT INTO jobs (
          external_id, title, company, location, job_type, 
          category, description, url, posted_date, source_url
        ) VALUES (
          ${jobData.external_id}, ${jobData.title}, ${jobData.company}, 
          ${jobData.location}, ${jobData.job_type}, ${jobData.category}, 
          ${jobData.description}, ${jobData.url}, ${jobData.posted_date}, ${sourceUrl}
        )
      `;
      return "new";
    }
  } catch (error) {
    console.error("Error processing job in scheduled import:", error);
    throw error;
  }
}
