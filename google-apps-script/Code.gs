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
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    let memberId;
    try {
      const registrationSheet = spreadsheet.getSheetByName('Registrations') || spreadsheet.insertSheet('Registrations');
      const registrationHeaders = [
        'Name', 'Batch / year', 'Class / section', 'Date of birth',
        'Profession / designation', 'Organisation / company', 'Address', 'City',
        'PIN / postal code', 'State / province / country', 'Email', 'Mobile 1',
        'Mobile 2', 'Participation', 'Areas of interest', 'Other support',
        'Declaration', 'Public directory consent', 'Submitted at', 'Member ID', 'Submission ID'
      ];
      if (registrationSheet.getLastRow() === 0) {
        registrationSheet.appendRow(registrationHeaders);
      } else {
        const existingHeaders = registrationSheet.getRange(1, 1, 1, registrationSheet.getLastColumn()).getValues()[0];
        registrationHeaders.forEach((header) => {
          if (existingHeaders.indexOf(header) === -1) {
            registrationSheet.getRange(1, registrationSheet.getLastColumn() + 1).setValue(header);
            existingHeaders.push(header);
          }
        });
      }

      const submissionId = String(params.submission_id || '').trim();
      const headers = registrationSheet.getRange(1, 1, 1, registrationSheet.getLastColumn()).getValues()[0];
      const memberIdColumn = headers.indexOf('Member ID') + 1;
      const submissionIdColumn = headers.indexOf('Submission ID') + 1;
      if (submissionId && registrationSheet.getLastRow() > 1) {
        const savedSubmissionIds = registrationSheet.getRange(2, submissionIdColumn, registrationSheet.getLastRow() - 1, 1).getValues();
        const priorRowIndex = savedSubmissionIds.findIndex((row) => String(row[0]) === submissionId);
        if (priorRowIndex !== -1) {
          memberId = String(registrationSheet.getRange(priorRowIndex + 2, memberIdColumn).getValue());
          return ContentService.createTextOutput(JSON.stringify({ status: 'success', memberId: memberId }))
            .setMimeType(ContentService.MimeType.JSON);
        }
      }

      const prefix = /^\d{4}$/.test(batchYear) ? batchYear : 'UNKNOWN';
      let highestSerial = 0;
      if (registrationSheet.getLastRow() > 1) {
        const memberIds = registrationSheet.getRange(2, memberIdColumn, registrationSheet.getLastRow() - 1, 1).getValues();
        const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const idPattern = new RegExp('^' + escapedPrefix + '/(\\d+)$');
        memberIds.forEach((row) => {
          const match = String(row[0] || '').match(idPattern);
          if (match) highestSerial = Math.max(highestSerial, Number(match[1]));
        });
      }
      memberId = prefix + '/' + String(highestSerial + 1).padStart(4, '0');

      registrationSheet.appendRow([
        name, batchYear, params.class_section || '', params.date_of_birth || '',
        params.profession || '', params.organization || '', params.address || '',
        params.city || '', params.pin_code || '', params.state || '', params.email || '',
        params.mobile_primary || '', params.mobile_secondary || '', params.participation || '',
        params.areas_of_interest || '', params.other_support || '', params.declaration || '',
        publicConsent ? 'Yes' : 'No', params.submitted_at || new Date().toLocaleString(),
        memberId, submissionId
      ]);
      if (publicConsent) directorySheet.appendRow([name, batchYear]);
    } finally {
      lock.releaseLock();
    }

    return ContentService.createTextOutput(JSON.stringify({ status: 'success', memberId: memberId }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: String(error) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
