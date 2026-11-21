import puppeteer from "puppeteer";

// Experimental: scrapes Internshala public HTML. Selectors and availability can
// change without notice. Replace with a licensed jobs API before relying on it.
const NAV_TIMEOUT = 15000;

export const FetchInternships = async (req, res) => {
  const { category } = req.query || {};

  if (typeof category !== "string" || !category.trim()) {
    return res.status(400).json({ error: "Category is required" });
  }

  const URL = `https://internshala.com/jobs/keywords-${encodeURIComponent(
    category.trim()
  )}`;

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(NAV_TIMEOUT);
    page.setDefaultNavigationTimeout(NAV_TIMEOUT);

    await page.goto(URL, { waitUntil: "networkidle2", timeout: NAV_TIMEOUT });
    await page.waitForSelector(".individual_internship", {
      timeout: NAV_TIMEOUT,
    });

    const internships = await page.evaluate(() => {
      return Array.from(document.querySelectorAll(".individual_internship"))
        .map((el) => {
          const title = el.querySelector("h3 a")?.innerText.trim();
          if (!title) return null;

          return {
            title,
            company:
              el.querySelector(".company_name")?.innerText.trim() ||
              "Unknown Company",
            location:
              el.querySelector(".locations span a")?.innerText.trim() ||
              "No Location",
            link: el.querySelector("a")?.href || "No Link",
            logo: el.querySelector(".internship_logo img")?.src || "No Logo",
            duration:
              el.querySelector(".ic-16-briefcase + span")?.innerText.trim() ||
              "Duration Not Specified",
            stipend:
              el.querySelector(".ic-16-money + span")?.innerText.trim() ||
              "Unpaid",
          };
        })
        .filter((item) => item !== null)
        .slice(0, 15);
    });

    return res.status(200).json(internships);
  } catch (error) {
    console.error("Error fetching internships:", error?.message);
    return res.status(500).json({ error: "Failed to fetch internships" });
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch (error) {
        console.error("Error closing browser:", error?.message);
      }
    }
  }
};
