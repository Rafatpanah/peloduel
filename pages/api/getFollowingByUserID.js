export default async function handler(req, res) {
  // console.log(req.body);
  const following = await fetch(
    `https://api.onepeloton.com/api/user/${req.body.user_id}/following`,
    {
      method: "GET",
      headers: {
        Cookie: `peloton_session_id=${req.body.session_id}`,
        "peloton-platform": "web",
        "Content-Type": "application/json",
      },
    }
  ).then((response) => response.json());

  // console.log(following);
  res.status(200).json(following);
}
