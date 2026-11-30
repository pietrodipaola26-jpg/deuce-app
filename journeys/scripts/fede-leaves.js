// Fede, the other player, gives up his seat in the full game, through the
// website's API as his own phone would.
var r = http.request(API + "/games/" + FULL_GAME_ID + "/seat", {
  method: "DELETE",
  headers: { "content-type": "application/json", authorization: "Bearer " + FEDE_TOKEN },
  body: "{}",
});
if (r.status !== 200) {
  throw new Error("Fede could not leave the game: " + r.status + " " + r.body);
}
