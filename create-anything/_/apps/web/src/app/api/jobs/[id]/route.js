import sql from "@/app/api/utils/sql";

// GET - Get a specific job by ID
export async function GET(request, { params }) {
  try {
    const { id } = params;

    const jobs = await sql`
      SELECT * FROM jobs WHERE id = ${id}
    `;

    if (jobs.length === 0) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    return Response.json(jobs[0]);
  } catch (error) {
    console.error("Error fetching job:", error);
    return Response.json({ error: "Failed to fetch job" }, { status: 500 });
  }
}

// PUT - Update a specific job
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();

    // Build dynamic update query
    const updateFields = [];
    const values = [];
    let paramCount = 0;

    const allowedFields = [
      "title",
      "company",
      "location",
      "job_type",
      "category",
      "description",
      "url",
      "posted_date",
      "source_url",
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

    // Add updated_at timestamp
    paramCount++;
    updateFields.push(`updated_at = $${paramCount}`);
    values.push(new Date().toISOString());

    // Add id for WHERE clause
    paramCount++;
    values.push(id);

    const updateQuery = `
      UPDATE jobs 
      SET ${updateFields.join(", ")} 
      WHERE id = $${paramCount} 
      RETURNING *
    `;

    const result = await sql(updateQuery, values);

    if (result.length === 0) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    return Response.json(result[0]);
  } catch (error) {
    console.error("Error updating job:", error);
    return Response.json({ error: "Failed to update job" }, { status: 500 });
  }
}

// DELETE - Delete a specific job
export async function DELETE(request, { params }) {
  try {
    const { id } = params;

    const result = await sql`
      DELETE FROM jobs WHERE id = ${id} RETURNING *
    `;

    if (result.length === 0) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    return Response.json({ message: "Job deleted successfully" });
  } catch (error) {
    console.error("Error deleting job:", error);
    return Response.json({ error: "Failed to delete job" }, { status: 500 });
  }
}
