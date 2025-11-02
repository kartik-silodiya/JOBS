import sql from "@/app/api/utils/sql";

// GET - List import logs with pagination
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const status = searchParams.get("status");

    const offset = (page - 1) * limit;

    // Build dynamic query
    let whereConditions = [];
    let queryParams = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      whereConditions.push(`status = $${paramCount}`);
      queryParams.push(status);
    }

    const whereClause =
      whereConditions.length > 0
        ? `WHERE ${whereConditions.join(" AND ")}`
        : "";

    // Get total count
    const countQuery = `SELECT COUNT(*) as count FROM import_logs ${whereClause}`;
    const countResult = await sql(countQuery, queryParams);
    const totalCount = parseInt(countResult[0].count);

    // Get import logs with pagination
    const logsQuery = `
      SELECT * FROM import_logs 
      ${whereClause}
      ORDER BY started_at DESC 
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    queryParams.push(limit, offset);

    const logs = await sql(logsQuery, queryParams);

    return Response.json({
      logs,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
        totalCount,
        limit,
      },
    });
  } catch (error) {
    console.error("Error fetching import logs:", error);
    return Response.json(
      { error: "Failed to fetch import logs" },
      { status: 500 },
    );
  }
}

// POST - Create a new import log (start an import)
export async function POST(request) {
  try {
    const body = await request.json();
    const { source_url } = body;

    // Validate required fields
    if (!source_url) {
      return Response.json(
        { error: "source_url is required" },
        { status: 400 },
      );
    }

    const result = await sql`
      INSERT INTO import_logs (source_url, status, started_at) 
      VALUES (${source_url}, 'processing', CURRENT_TIMESTAMP) 
      RETURNING *
    `;

    return Response.json(result[0], { status: 201 });
  } catch (error) {
    console.error("Error creating import log:", error);
    return Response.json(
      { error: "Failed to create import log" },
      { status: 500 },
    );
  }
}
