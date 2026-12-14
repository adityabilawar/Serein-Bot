import { LoginScreen } from "@/components/LoginScreen";
import { credentials, missingCredentials } from "@/lib/config";
import { storageMode } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <LoginScreen
      auth0={credentials().auth0}
      missing={missingCredentials()}
      storage={storageMode()}
    />
  );
}
