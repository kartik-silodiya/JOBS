import sql from "@/app/api/utils/sql";
import { parseJobXML } from "@/app/api/utils/xmlParser";

// Default job feed URLs
const DEFAULT_FEEDS = [
  "https://jobicy.com/?feed=job_feed",
  "https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time",
  "https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france",
  "https://jobicy.com/?feed=job_feed&job_categories=design-multimedia",
  "https://jobicy.com/?feed=job_feed&job_categories=data-science",
  "https://jobicy.com/?feed=job_feed&job_categories=copywriting",
  "https://jobicy.com/?feed=job_feed&job_categories=business",
  "https://jobicy.com/?feed=job_feed&job_categories=management",
  "https://www.higheredjobs.com/rss/articleFeed.cfm",
];

// POST - Start job import process
export async function POST(request) {
  try {
    const body = await request.json();
    const { source_urls, run_all = false } = body;

    // Determine which URLs to process
    const urlsToProcess = run_all ? DEFAULT_FEEDS : source_urls || [];

    if (urlsToProcess.length === 0) {
      return Response.json(
        { error: "No source URLs provided" },
        { status: 400 },
      );
    }

    const results = [];

    // Process each URL
    for (const sourceUrl of urlsToProcess) {
      try {
        const result = await importJobsFromSource(sourceUrl);
        results.push(result);
      } catch (error) {
        console.error(`Error importing from ${sourceUrl}:`, error);
        results.push({
          source_url: sourceUrl,
          success: false,
          error: error.message,
        });
      }
    }

    return Response.json({
      success: true,
      results,
      message: `Processed ${results.length} job feeds`,
    });
  } catch (error) {
    console.error("Error in job import:", error);
    return Response.json(
      { error: "Failed to start job import" },
      { status: 500 },
    );
  }
}

// GET - Get available job feed URLs
export async function GET() {
  return Response.json({
    default_feeds: DEFAULT_FEEDS,
    total_feeds: DEFAULT_FEEDS.length,
  });
}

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

    // Fetch XML data from source
    console.log(`Fetching jobs from: ${sourceUrl}`);
    const response = await fetch(sourceUrl, {
      headers: {
        "User-Agent": "Job Importer Bot 1.0",
      },
      timeout: 30000, // 30 second timeout
    });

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

    // Process each job
    for (const job of jobData) {
      try {
        await processJob(job, sourceUrl, importLog.id);

        // Check if job was new or updated
        const existingJob = await sql`
          SELECT id FROM jobs WHERE external_id = ${job.external_id}
        `;

        if (existingJob.length === 0) {
          newJobs++;
        } else {
          updatedJobs++;
        }
      } catch (jobError) {
        console.error(`Failed to process job ${job.external_id}:`, jobError);
        failedJobs++;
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
    console.error(`Import failed for ${sourceUrl}:`, error);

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

async function processJob(jobData, sourceUrl, importLogId) {
  if (!jobData.external_id || !jobData.title) {
    throw new Error("Job missing required fields: external_id or title");
  }

  // Add job to processing queue
  await sql`
    INSERT INTO job_queue (import_log_id, job_data, status, created_at)
    VALUES (${importLogId}, ${JSON.stringify(jobData)}, 'pending', CURRENT_TIMESTAMP)
  `;

  // Process job immediately (in a real queue system, this would be handled by workers)
  await processJobFromQueue(jobData, sourceUrl);
}

async function processJobFromQueue(jobData, sourceUrl) {
  try {
    // Check if job already exists
    const existingJob = await sql`
      SELECT * FROM jobs WHERE external_id = ${jobData.external_id}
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
    }
  } catch (error) {
    console.error("Error processing job from queue:", error);
    throw error;
  }
}
