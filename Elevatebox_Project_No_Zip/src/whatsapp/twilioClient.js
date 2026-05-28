export async function sendWhatsAppMessage({ to, body }, config, fetchImpl = fetch) {
  if (!config.twilio.accountSid || !config.twilio.authToken) {
    return { skipped: true, reason: "Twilio credentials are not configured" };
  }
  const url = `https://api.twilio.com/2010-04-01/Accounts/${config.twilio.accountSid}/Messages.json`;
  const params = new URLSearchParams({
    From: config.twilio.whatsappFrom,
    To: to,
    Body: body
  });
  const auth = Buffer.from(`${config.twilio.accountSid}:${config.twilio.authToken}`).toString("base64");
  const response = await fetchImpl(url, {
    method: "POST",
    headers: {
      authorization: `Basic ${auth}`,
      "content-type": "application/x-www-form-urlencoded"
    },
    body: params
  });
  if (!response.ok) throw new Error(`Twilio send failed with ${response.status}`);
  return response.json();
}
