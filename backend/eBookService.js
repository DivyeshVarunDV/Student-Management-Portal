const puppeteer = require('puppeteer');

async function searchIEEEXplore(query) {
  let browser;
  try {
    browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage();
    const url = `https://ieeexplore.ieee.org/search/searchresult.jsp?queryText=${encodeURIComponent(query)}`;
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });

    const results = await page.evaluate(() => {
      const items = [];
      document.querySelectorAll('.List-results-items, .result-item').forEach(el => {
        const titleEl = el.querySelector('h3 a, .result-item-title a');
        const authorsEl = el.querySelector('.author, .authors');
        if (titleEl) {
          items.push({
            platform: 'IEEE Xplore',
            title: titleEl.textContent.trim(),
            authors: authorsEl ? authorsEl.textContent.trim() : 'Unknown',
            link: titleEl.href
          });
        }
      });
      return items.slice(0, 5);
    });

    return results;
  } catch (error) {
    console.error('IEEE search error:', error);
    return [];
  } finally {
    if (browser) await browser.close();
  }
}

async function searchSpringerLink(query) {
  let browser;
  try {
    browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage();
    const url = `https://link.springer.com/search?query=${encodeURIComponent(query)}`;
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });

    const results = await page.evaluate(() => {
      const items = [];
      document.querySelectorAll('.app-card-open, .result-item').forEach(el => {
        const titleEl = el.querySelector('h3 a, .title a');
        const authorsEl = el.querySelector('.u-meta, .authors');
        if (titleEl) {
          items.push({
            platform: 'SpringerLink',
            title: titleEl.textContent.trim(),
            authors: authorsEl ? authorsEl.textContent.trim() : 'Unknown',
            link: titleEl.href
          });
        }
      });
      return items.slice(0, 5);
    });

    return results;
  } catch (error) {
    console.error('Springer search error:', error);
    return [];
  } finally {
    if (browser) await browser.close();
  }
}

async function searchScienceDirect(query) {
  let browser;
  try {
    browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage();
    const url = `https://www.sciencedirect.com/search?qs=${encodeURIComponent(query)}`;
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });

    const results = await page.evaluate(() => {
      const items = [];
      document.querySelectorAll('.result-item-content, .result-item').forEach(el => {
        const titleEl = el.querySelector('h2 .title-text, .result-list-title-link');
        const authorsEl = el.querySelector('.Authors, .authors');
        if (titleEl) {
          items.push({
            platform: 'ScienceDirect',
            title: titleEl.textContent.trim(),
            authors: authorsEl ? authorsEl.textContent.trim() : 'Unknown',
            link: titleEl.href || titleEl.closest('a')?.href
          });
        }
      });
      return items.slice(0, 5);
    });

    return results;
  } catch (error) {
    console.error('ScienceDirect search error:', error);
    return [];
  } finally {
    if (browser) await browser.close();
  }
}

module.exports = { searchIEEEXplore, searchSpringerLink, searchScienceDirect };