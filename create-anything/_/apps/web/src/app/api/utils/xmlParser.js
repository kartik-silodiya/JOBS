// XML Parser utility for job feeds
export function parseJobXML(xmlString) {
  try {
    // Basic XML parsing without external dependencies
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, "text/xml");

    // Check for parsing errors
    const parseError = xmlDoc.querySelector("parsererror");
    if (parseError) {
      throw new Error("XML parsing error: " + parseError.textContent);
    }

    const jobs = [];

    // Handle different XML structures for different job feeds
    let jobItems = xmlDoc.querySelectorAll("item");

    // If no items found, try different selectors for different feed formats
    if (jobItems.length === 0) {
      jobItems = xmlDoc.querySelectorAll("job");
    }

    jobItems.forEach((item, index) => {
      try {
        const job = extractJobData(item);
        if (job && job.title) {
          jobs.push(job);
        }
      } catch (error) {
        console.error(`Error parsing job item ${index}:`, error);
      }
    });

    return jobs;
  } catch (error) {
    console.error("XML parsing error:", error);
    throw error;
  }
}

function extractJobData(jobElement) {
  const getTextContent = (selector) => {
    const element = jobElement.querySelector(selector);
    return element ? element.textContent.trim() : null;
  };

  const getAttributeValue = (selector, attribute) => {
    const element = jobElement.querySelector(selector);
    return element ? element.getAttribute(attribute) : null;
  };

  // Extract basic job information with fallbacks for different XML structures
  const title =
    getTextContent("title") ||
    getTextContent("job_title") ||
    getTextContent("name");
  const company =
    getTextContent("company") ||
    getTextContent("company_name") ||
    getTextContent("employer");
  const location =
    getTextContent("location") ||
    getTextContent("job_location") ||
    getTextContent("city");
  const description =
    getTextContent("description") ||
    getTextContent("job_description") ||
    getTextContent("content:encoded") ||
    getTextContent("content");
  const url =
    getTextContent("link") ||
    getTextContent("url") ||
    getTextContent("job_url") ||
    getAttributeValue("link", "href");

  // Extract job type and category
  const jobType =
    getTextContent("job_type") ||
    getTextContent("type") ||
    getTextContent("employment_type");
  const category =
    getTextContent("category") ||
    getTextContent("job_category") ||
    getTextContent("industry");

  // Extract dates
  const postedDateText =
    getTextContent("pubDate") ||
    getTextContent("published") ||
    getTextContent("date_posted");
  let postedDate = null;
  if (postedDateText) {
    const parsedDate = new Date(postedDateText);
    if (!isNaN(parsedDate.getTime())) {
      postedDate = parsedDate.toISOString();
    }
  }

  // Generate external ID from guid or create one from title + company
  let externalId =
    getTextContent("guid") || getTextContent("id") || getTextContent("job_id");
  if (!externalId && title && company) {
    // Create a simple hash-like ID from title and company
    externalId = btoa(
      (title + company + (postedDateText || "")).slice(0, 50),
    ).replace(/[^a-zA-Z0-9]/g, "");
  } else if (!externalId && title) {
    // Fallback to title-based ID
    externalId = btoa(title.slice(0, 50)).replace(/[^a-zA-Z0-9]/g, "");
  }

  return {
    external_id: externalId,
    title,
    company,
    location,
    job_type: jobType,
    category,
    description: cleanDescription(description),
    url,
    posted_date: postedDate,
  };
}

function cleanDescription(description) {
  if (!description) return null;

  // Remove HTML tags and decode HTML entities
  let cleaned = description.replace(/<[^>]*>/g, "");

  // Decode common HTML entities
  const htmlEntities = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&apos;": "'",
    "&nbsp;": " ",
  };

  for (const [entity, char] of Object.entries(htmlEntities)) {
    cleaned = cleaned.replace(new RegExp(entity, "g"), char);
  }

  // Remove extra whitespace
  cleaned = cleaned.replace(/\s+/g, " ").trim();

  // Truncate if too long (database optimization)
  if (cleaned.length > 5000) {
    cleaned = cleaned.substring(0, 5000) + "...";
  }

  return cleaned;
}
