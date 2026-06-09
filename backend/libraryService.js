const puppeteer = require('puppeteer');

const KOHA_URL = 'http://117.239.104.60:8081/';

async function searchCatalog(query) {
  let browser;
  try {
    console.log(`Searching Koha catalog for: ${query}`);
    
    browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    
    const searchUrl = `${KOHA_URL}/cgi-bin/koha/opac-search.pl?q=${encodeURIComponent(query)}`;
    console.log(`Navigating to: ${searchUrl}`);
    
    await page.goto(searchUrl, { 
      waitUntil: 'networkidle2',
      timeout: 30000
    });

    const results = await page.evaluate(() => {
      const books = [];
      
      // First try: Look for any links with opac-detail
      const titleLinks = document.querySelectorAll('a[href*="opac-detail"]');
      
      titleLinks.forEach(link => {
        const titleText = link.textContent.trim();
        if (titleText && titleText !== 'No cover image available' && titleText.length > 2) {
          const bookUrl = link.href;
          const row = link.closest('tr') || link.closest('div');
          let author = 'Unknown Author';
          let availability = 'Available';
          
          if (row) {
            const rowText = row.textContent;
            
            // Try multiple methods to extract author
            const authorEl = row.querySelector('.author') || row.querySelector('[class*="author"]');
            if (authorEl) {
              author = authorEl.textContent.trim();
            } else {
              // Fallback: split by common separators and look for author-like text
              const parts = rowText.split(/[\n\t\r]+/).map(p => p.trim()).filter(p => p.length > 0);
              for (let i = 1; i < parts.length; i++) {
                const part = parts[i];
                if (part && part !== titleText && !part.toLowerCase().includes('available') && 
                    !part.toLowerCase().includes('loan') && part.length > 2 && part.length < 100) {
                  author = part;
                  break;
                }
              }
            }
            
            // Clean up author text
            if (author && author !== 'Unknown Author') {
              author = author.replace(/^by\s+/i, '').replace(/[;,].*$/, '').trim();
            }
            
            // Availability check
            if (rowText.toLowerCase().includes('not available')) {
              availability = 'Not available';
            } else if (rowText.toLowerCase().includes('checked out')) {
              availability = 'Checked out';
            }
          }
          
          books.push({
            title: titleText,
            author: author,
            availability: availability,
            url: bookUrl
          });
        }
      });
      
      return books;
    });

    console.log(`Found ${results.length} results`);
    return results;
    
  } catch (error) {
    console.error('Error searching Koha catalog:', error);
    return [];
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function getBorrowedBooks(studentId) {
  let browser;
  try {
    console.log(`Fetching borrowed books for student: ${studentId}`);
    
    browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    
    // Navigate to login page
    const loginUrl = `${KOHA_URL}/cgi-bin/koha/opac-user.pl`;
    console.log(`Navigating to login: ${loginUrl}`);
    
    await page.goto(loginUrl, { 
      waitUntil: 'networkidle2',
      timeout: 30000
    });
    
    // Check if login form exists
    const loginForm = await page.$('#auth');
    if (!loginForm) {
      throw new Error('Login form not found');
    }
    
    // Fill login form (assuming student ID is both username and password)
    await page.type('#userid', studentId);
    await page.type('#password', studentId); // You may need to adjust this
    
    // Submit login
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2' }),
      page.click('#auth input[type="submit"]')
    ]);
    
    // Check if login was successful
    const isLoggedIn = await page.$('.loggedin') || await page.$('#user-menu');
    if (!isLoggedIn) {
      throw new Error('Login failed - invalid credentials');
    }
    
    // Navigate to account summary
    await page.goto(`${KOHA_URL}/cgi-bin/koha/opac-user.pl`, { 
      waitUntil: 'networkidle2' 
    });
    
    // Extract borrowed books
    const borrowedData = await page.evaluate(() => {
      const books = [];
      let fines = 0;
      
      // Look for borrowed books table
      const bookRows = document.querySelectorAll('#checkoutst tbody tr, .checkouts tbody tr');
      
      bookRows.forEach((row, index) => {
        const titleEl = row.querySelector('td:first-child a') || row.querySelector('.title a');
        const dueDateEl = row.querySelector('.date_due') || row.querySelector('td:nth-child(3)');
        const authorEl = row.querySelector('.author') || row.querySelector('td:nth-child(2)');
        
        if (titleEl) {
          const dueDate = dueDateEl ? dueDateEl.textContent.trim() : 'Unknown';
          const today = new Date();
          const due = new Date(dueDate);
          
          books.push({
            id: index + 1,
            title: titleEl.textContent.trim(),
            author: authorEl ? authorEl.textContent.trim() : 'Unknown Author',
            dueDate: dueDate,
            isOverdue: due < today
          });
        }
      });
      
      // Look for fines
      const fineEl = document.querySelector('.fine, .fees, [class*="fine"]');
      if (fineEl) {
        const fineText = fineEl.textContent;
        const fineMatch = fineText.match(/([0-9]+\.?[0-9]*)/); 
        if (fineMatch) {
          fines = parseFloat(fineMatch[1]);
        }
      }
      
      return { books, fines };
    });
    
    console.log(`Found ${borrowedData.books.length} borrowed books`);
    return borrowedData;
    
  } catch (error) {
    console.error('Error fetching borrowed books from Koha:', error);
    return { books: [], fines: 0 };
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

module.exports = { searchCatalog, getBorrowedBooks };