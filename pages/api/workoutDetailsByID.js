// Next.js API route support: https://nextjs.org/docs/api-routes/introduction

export default async function handler(req, res) {
  const workoutRequest = req.body;

  // console.log(workoutRequest);

  const workoutDetails = await Promise.all(
    workoutRequest.map(
      async (singleReqeust) =>
        await Promise.all([
          fetch(`https://api.onepeloton.com/api/user/${singleReqeust.userID}`, {
            method: "GET",
            headers: {
              Cookie: `peloton_session_id=${singleReqeust.session_id}`,
              "peloton-platform": "web",
              "Content-Type": "application/json",
            },
          }).then((response) => response.json()),
          fetch(
            `https://api.onepeloton.com/api/workout/${singleReqeust.workoutID}/performance_graph?every_n=2`,
            {
              method: "GET",
              headers: {
                Cookie: `peloton_session_id=${singleReqeust.session_id}`,
                "peloton-platform": "web",
                "Content-Type": "application/json",
              },
            }
          ).then((response) => response.json()),
          fetch(
            `https://api.onepeloton.com/api/workout/${singleReqeust.workoutID}`,
            {
              method: "GET",
              headers: {
                Cookie: `peloton_session_id=${singleReqeust.session_id}`,
                "peloton-platform": "web",
                "Content-Type": "application/json",
              },
            }
          ).then((response) => response.json()),
        ])
    )
  );

  // console.log(workoutDetails);

  // convert response to object
  const response = workoutDetails.map((user) => ({
    user: { id: user[0].id, username: user[0].username },
    workoutDetails: user[1],
    workoutInfo: user[2],
  }));

  res.status(200).json(response);
}
