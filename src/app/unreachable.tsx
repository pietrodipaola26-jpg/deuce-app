import { useState } from "react";

import { Screen } from "@/components/screen";
import { Button, Heading } from "@/components/ui";
import { useSession } from "@/lib/session";

/**
 * Signed in, but Deuce could not be reached to say who this is: no connection,
 * or the server is having a bad moment. Nothing is signed out.
 */
export default function Unreachable() {
  const { retry } = useSession();
  const [pending, setPending] = useState(false);

  async function again() {
    setPending(true);
    try {
      await retry();
    } finally {
      setPending(false);
    }
  }

  return (
    <Screen bare footer={<Button label="Try again" onPress={again} pending={pending} />}>
      <Heading
        title="We could not reach Deuce"
        lead="Check your connection and try again. You have not been signed out."
      />
    </Screen>
  );
}
