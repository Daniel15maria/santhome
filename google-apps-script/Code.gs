/**
 * Santhome Alumni public directory endpoint.
 * Sheet1 is the public directory (Name and Batch/year only).
 * Registrations is the private owner-only tab containing all submitted fields.
 */
const SPREADSHEET_ID = '1w09WghGddMGCGQp_aiFxa8nI3Vb8CXm_MfnybvP7mRo';

function doGet(e) {
  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName('Sheet1');
    if (!sheet) throw new Error('Sheet1 was not found.');

    const rows = sheet.getDataRange().getValues();
    const data = rows.slice(1)
      .filter((row) => row[0])
      .map((row) => ({ name: String(row[0]).trim(), batchYear: row[1] ? String(row[1]).trim() : '' }));
    const result = JSON.stringify({ status: 'success', data: data });
    const callback = e && e.parameter && e.parameter.callback;

    // JSONP lets the static GitHub Pages website read the public directory.
    if (callback && /^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
      return ContentService.createTextOutput(callback + '(' + result + ');')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return ContentService.createTextOutput(result).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    const result = JSON.stringify({ status: 'error', message: String(error) });
    const callback = e && e.parameter && e.parameter.callback;
    if (callback && /^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
      return ContentService.createTextOutput(callback + '(' + result + ');')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return ContentService.createTextOutput(result).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const params = (e && e.parameter) || {};
    const name = String(params.name || '').trim();
    const batchYear = String(params.batchYear || params.batch_year || '').trim();
    const publicConsent = String(params.publicConsent || '').toLowerCase() === 'yes';

    if (!name || !batchYear) {
      throw new Error('Name and batch/year are required.');
    }

    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const directorySheet = spreadsheet.getSheetByName('Sheet1');
    if (!directorySheet) throw new Error('Sheet1 was not found.');
    const registrationHeaders = [
      'Name', 'Batch / year', 'Class / section', 'Date of birth',
      'Profession / designation', 'Organisation / company', 'Address', 'City',
      'PIN / postal code', 'State / province / country', 'Email', 'Mobile 1',
      'Mobile 2', 'Participation', 'Areas of interest', 'Other support',
      'Declaration', 'Public directory consent', 'Submitted at'
    ];
    const registrationSheet = spreadsheet.getSheetByName('Registrations') || spreadsheet.insertSheet('Registrations');
    if (registrationSheet.getLastRow() === 0) registrationSheet.appendRow(registrationHeaders);

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      registrationSheet.appendRow([
        name, batchYear, params.class_section || '', params.date_of_birth || '',
        params.profession || '', params.organization || '', params.address || '',
        params.city || '', params.pin_code || '', params.state || '', params.email || '',
        params.mobile_primary || '', params.mobile_secondary || '', params.participation || '',
        params.areas_of_interest || '', params.other_support || '', params.declaration || '',
        publicConsent ? 'Yes' : 'No', params.submitted_at || new Date().toLocaleString()
      ]);
      if (publicConsent) directorySheet.appendRow([name, batchYear]);
    } finally {
      lock.releaseLock();
    }

    return ContentService.createTextOutput(JSON.stringify({ status: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: String(error) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
