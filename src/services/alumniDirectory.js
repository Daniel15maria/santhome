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

export async function saveRegistration(registration) {
  const payload = new URLSearchParams({
    ...registration,
    publicConsent: registration.show_in_directory === 'Yes' ? 'yes' : 'no',
  });
  const response = await fetch(alumniDirectoryUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: payload.toString(),
  });
  if (!response.ok) throw new Error('The registration was emailed, but the alumni list could not be updated.');
  const result = await response.json();
  if (result?.status !== 'success') {
    throw new Error(result?.message || 'The registration was emailed, but the alumni list could not be updated.');
  }
  const updatedAlumni = await fetchAlumniDirectory();
  if (registration.show_in_directory === 'Yes' && !updatedAlumni.some((person) => person.name === registration.name && person.batchYear === registration.batch_year)) {
    throw new Error('The registration was saved, but it has not appeared in the public list yet.');
  }
  return updatedAlumni;
}
