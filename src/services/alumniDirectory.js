export const alumniDirectoryUrl = 'https://script.google.com/macros/s/AKfycbwE0yA8Mhx4cA_64WIjYCsIXMyPlC8FEY98BleUQ94oLjxnhZXHN0zVHSqufG3ymOd_/exec';

export async function fetchAlumniDirectory() {
  const response = await fetch(`${alumniDirectoryUrl}?refresh=${Date.now()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error('The alumni list could not be reached.');
  const result = await response.json();
  if (result?.status !== 'success' || !Array.isArray(result.data)) {
    throw new Error(result?.message || 'The alumni list could not be loaded.');
  }
  return result.data;
}

export async function saveRegistration(registration, submissionId) {
  const payload = new URLSearchParams({
    ...registration,
    submission_id: submissionId,
    publicConsent: registration.show_in_directory === 'Yes' ? 'yes' : 'no',
  });
  const response = await fetch(alumniDirectoryUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: payload.toString(),
  });
  if (!response.ok) throw new Error('The registration could not be saved to the alumni spreadsheet.');
  const result = await response.json();
  if (result?.status !== 'success') {
    throw new Error(result?.message || 'The registration could not be saved to the alumni spreadsheet.');
  }
  if (!result.memberId) throw new Error('The registration was saved, but no member ID was returned. Please contact the alumni association.');
  let updatedAlumni = [];
  try {
    updatedAlumni = await fetchAlumniDirectory();
  } catch (error) {
    // The registration and its ID are already safely saved; directory refresh can retry independently.
  }
  return { memberId: result.memberId, alumni: updatedAlumni };
}
