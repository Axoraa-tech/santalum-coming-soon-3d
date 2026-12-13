/**
 * "Join the Circle" → Google Sheet + email alert.
 *
 * Paste this into the Sheet's Extensions → Apps Script editor, then deploy it as a
 * web app (see README → "Circle sign-ups"). The site's /api/circle route POSTs
 * { firstName, email, whatsapp, source, at } as JSON to the web app URL.
 */

// Who gets the "new sign-up" email. Separate several addresses with commas.
const NOTIFY_TO = "info@aqsa.co";

// Any long random string. Put the same value at the end of CIRCLE_WEBHOOK_URL
// on Vercel as ?token=... so nobody else can add rows by finding the URL.
const TOKEN = "CHANGE-ME-to-a-long-random-string";

// Only needed if this script was created at script.google.com instead of from the Sheet
// (Extensions → Apps Script). Paste the ID from the Sheet's URL:
// https://docs.google.com/spreadsheets/d/THIS_PART/edit
const SHEET_ID = "";

const SHEET_NAME = "Circle";
const HEADERS = ["Joined at (IST)", "First name", "Email", "WhatsApp", "Source"];

function doPost(e) {
  if (!e || !e.parameter || e.parameter.token !== TOKEN) {
    return reply({ ok: false, error: "unauthorised" });
  }

  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: "bad json" });
  }

  const firstName = clean(data.firstName, 80);
  const email = clean(data.email, 160);
  const whatsapp = clean(data.whatsapp, 24);
  const source = clean(data.source, 40);
  const at = data.at ? new Date(data.at) : new Date();
  if (!email) return reply({ ok: false, error: "missing email" });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet();
    sheet.appendRow([at, firstName, email, whatsapp, source]);
  } finally {
    lock.releaseLock();
  }

  try {
    MailApp.sendEmail({
      to: NOTIFY_TO,
      replyTo: email,
      subject: "New Santalum Circle sign-up: " + firstName,
      body:
        "Someone joined the Santalum Circle on the coming-soon page.\n\n" +
        "Name: " + firstName + "\n" +
        "Email: " + email + "\n" +
        "WhatsApp: " + (whatsapp || "-") + "\n" +
        "Time: " + Utilities.formatDate(at, "Asia/Kolkata", "d MMM yyyy, h:mm a") + " IST\n\n" +
        "All sign-ups: " + getSpreadsheet().getUrl(),
    });
  } catch (err) {
    // The row is already saved; a failed email (e.g. daily quota) should not fail the sign-up.
    console.error("email failed", err);
  }

  return reply({ ok: true });
}

// Opening the web app URL in a browser shows this, which is a quick way to check the deploy.
function doGet() {
  return reply({ ok: true, service: "santalum-circle" });
}

function getSpreadsheet() {
  const ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error(
      "No spreadsheet found. Open this script from the Sheet (Extensions → Apps Script), or set SHEET_ID at the top."
    );
  }
  return ss;
}

function getSheet() {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.getRange("A:A").setNumberFormat("d mmm yyyy, h:mm am/pm");
    sheet.getRange("D:D").setNumberFormat("@"); // keep +91... as text, not a number
  }
  return sheet;
}

// Trim, cap length, and stop values like "=..." or "+91..." being read as formulas.
function clean(value, max) {
  let s = String(value == null ? "" : value).trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Run this once from the editor (select "testSignup" → Run) to grant permissions
// and check that a row and an email arrive.
function testSignup() {
  const res = doPost({
    parameter: { token: TOKEN },
    postData: {
      contents: JSON.stringify({
        firstName: "Test",
        email: "test@example.com",
        whatsapp: "+919800000000",
        source: "editor-test",
        at: new Date().toISOString(),
      }),
    },
  });
  console.log(res.getContent());
}
