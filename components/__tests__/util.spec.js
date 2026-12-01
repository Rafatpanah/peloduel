import { stringToColor } from "../util";

test("assigns a stable graph color to a username", () => {
  expect(stringToColor("magicschoolbus")).toBe("rgb(135,206,235)");
});
