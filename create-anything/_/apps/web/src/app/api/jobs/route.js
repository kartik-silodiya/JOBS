import sql from "@/app/api/utils/sql";

// GET - List jobs with filtering and pagination
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const category = searchParams.get("category");
    const jobType = searchParams.get("jobType");
    const company = searchParams.get("company");
    const search = searchParams.get("search");

    const offset = (page - 1) * limit;

    // Build dynamic query
    let whereConditions = [];
    let queryParams = [];
    let paramCount = 0;

    if (category) {
      paramCount++;
      whereConditions.push(`category = $${paramCount}`);
      queryParams.push(category);
    }

    if (jobType) {
      paramCount++;
      whereConditions.push(`job_type = $${paramCount}`);
      queryParams.push(jobType);
    }

    if (company) {
      paramCount++;
      whereConditions.push(`LOWER(company) LIKE LOWER($${paramCount})`);
      queryParams.push(`%${company}%`);
    }

    if (search) {
      paramCount++;
      whereConditions.push(
        `(LOWER(title) LIKE LOWER($${paramCount}) OR LOWER(description) LIKE LOWER($${paramCount}))`,
      );
      queryParams.push(`%${search}%`);
    }

    const whereClause =
      whereConditions.length > 0
        ? `WHERE ${whereConditions.join(" AND ")}`
        : "";

    // Get total count
    const countQuery = `SELECT COUNT(*) as count FROM jobs ${whereClause}`;
    const countResult = await sql(countQuery, queryParams);
    const totalCount = parseInt(countResult[0].count);

    // Get jobs with pagination
    const jobsQuery = `
      SELECT * FROM jobs 
      ${whereClause}
      ORDER BY created_at DESC 
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    queryParams.push(limit, offset);

    const jobs = await sql(jobsQuery, queryParams);

    return Response.json({
      jobs,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
        totalCount,
        limit,
      },
    });
  } catch (error) {
    console.error("Error fetching jobs:", error);
    return Response.json({ error: "Failed to fetch jobs" }, { status: 500 });
  }
}

// POST - Create a new job
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      external_id,
      title,
      company,
      location,
      job_type,
      category,
      description,
      url,
      posted_date,
      source_url,
    } = body;

    // Validate required fields
    if (!external_id || !title) {
      return Response.json(
        { error: "external_id and title are required" },
        { status: 400 },
      );
    }

    const result = await sql`
      INSERT INTO jobs (
        external_id, title, company, location, job_type, 
        category, description, url, posted_date, source_url, updated_at
      ) VALUES (
        ${external_id}, ${title}, ${company}, ${location}, ${job_type}, 
        ${category}, ${description}, ${url}, ${posted_date}, ${source_url}, CURRENT_TIMESTAMP
      ) RETURNING *
    `;

    return Response.json(result[0], { status: 201 });
  } catch (error) {
    console.error("Error creating job:", error);
    if (error.code === "23505") {
      // Unique violation
      return Response.json(
        { error: "Job with this external_id already exists" },
        { status: 409 },
      );
    }
    return Response.json({ error: "Failed to create job" }, { status: 500 });
  }
}
