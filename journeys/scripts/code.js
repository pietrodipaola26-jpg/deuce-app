// The newest sign-in code sent to EMAIL, read from the local mailbox (Mailpit),
// as output.code. Maestro runs this with its own JavaScript, which has `http`.
var list = json(http.get(MAIL + "/api/v1/search?query=" + encodeURIComponent("to:" + EMAIL)).body);
if (!list.messages || list.messages.length === 0) {
  throw new Error("No email has reached " + EMAIL + " yet.");
}
var message = json(http.get(MAIL + "/api/v1/message/" + list.messages[0].ID).body);
var found = /\b(\d{6,10})\b/.exec(message.Subject + " " + message.Text);
if (!found) {
  throw new Error("The newest email to " + EMAIL + " has no code in it.");
}
output.code = found[1];
