import { auth } from "@repo/database";

async function test() {
  console.log(Object.keys(auth.api));
}

test();
