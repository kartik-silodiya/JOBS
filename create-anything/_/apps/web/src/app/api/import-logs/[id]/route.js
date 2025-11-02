import sql from "@/app/api/utils/sql";

// GET - Get a specific import log by ID
export async function GET(request, { params }) {
  try {
    const { id } = params;

    const logs = await sql`
      SELECT * FROM import_logs WHERE id = ${id}
    `;

    if (logs.length === 0) {
      return Response.json({ error: "Import log not found" }, { status: 404 });
    }

    return Response.json(logs[0]);
  } catch (error) {
    console.error("Error fetching import log:", error);
    return Response.json(
      { error: "Failed to fetch import log" },
      { status: 500 },
    );
  }
}

// PUT - Update import log (typically used by background processor)
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();

    // Build dynamic update query
    const updateFields = [];
    const values = [];
    let paramCount = 0;

    const allowedFields = [
      "status",
      "completed_at",
      "total_fetched",
      "total_imported",
      "new_jobs",
      "updated_jobs",
      "failed_jobs",
      "error_message",
    ];

    for (const field of allowedFields) {
      if (body.hasOwnProperty(field)) {
        paramCount++;
        updateFields.push(`${field} = $${paramCount}`);
        values.push(body[field]);
      }
    }

    if (updateFields.length === 0) {
      return Response.json(
        { error: "No valid fields to update" },
        { status: 400 },
      );
    }

    // Add id for WHERE clause
    paramCount++;
    values.push(id);

    const updateQuery = `
      UPDATE import_logs 
      SET ${updateFields.join(", ")} 
      WHERE id = $${paramCount} 
      RETURNING *
    `;

    const result = await sql(updateQuery, values);

    if (result.length === 0) {
      return Response.json({ error: "Import log not found" }, { status: 404 });
    }

    return Response.json(result[0]);
  } catch (error) {
    console.error("Error updating import log:", error);
    return Response.json(
      { error: "Failed to update import log" },
      { status: 500 },
    );
  }
}
