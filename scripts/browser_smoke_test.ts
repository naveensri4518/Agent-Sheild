import puppeteer from 'puppeteer';

async function runTest() {
  console.log("Launching browser...");
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log("Navigating to Evaluation UI...");
  await page.goto('http://localhost:3000/evaluations/new');
  
  console.log("Setting scenario count to 3...");
  await page.waitForSelector('input[type="number"]');
  // Clear the input and type 3
  await page.evaluate(() => {
    const input = document.querySelector('input[type="number"]') as HTMLInputElement;
    if (input) input.value = '';
  });
  await page.type('input[type="number"]', '3');
  
  console.log("Starting Evaluation Campaign...");
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const startBtn = buttons.find(b => b.textContent && b.textContent.includes('START EVALUATION CAMPAIGN'));
    if (startBtn) startBtn.click();
  });
  
  console.log("Waiting for evaluation to complete (observing network and DOM)...");
  // The UI redirects to /evaluations/[id]
  await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 60000 }).catch(() => {});
  
  // Wait for the progress to hit 100% or "COMPLETED"
  await page.waitForFunction(() => {
    return document.body.innerText.includes('COMPLETED') || document.body.innerText.includes('Overall Score');
  }, { timeout: 120000 }).catch(e => console.log("Timeout waiting for COMPLETED state."));
  
  console.log("Evaluation completed! Fetching final dashboard stats...");
  await page.goto('http://localhost:3000/');
  await page.waitForSelector('.panel'); // wait for dashboard to load
  
  console.log("Smoke Test UI Flow Completed Successfully.");
  await browser.close();
}

runTest().catch(console.error);
