package ar.nico.adondetrabajo;

import android.os.CancellationSignal;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.util.concurrent.Executor;
import org.json.JSONObject;

/** Abre el selector de cuentas de Google del celu y le pasa el resultado a la página (window.__adtGoogle). */
final class GoogleLogin {
  private GoogleLogin() {}

  static void start(final MainActivity a, String webClientId) {
    GetSignInWithGoogleOption opt = new GetSignInWithGoogleOption.Builder(webClientId).build();
    GetCredentialRequest req = new GetCredentialRequest.Builder().addCredentialOption(opt).build();
    Executor main = new Executor() { @Override public void execute(Runnable r) { a.runOnUiThread(r); } };
    CredentialManager.create(a).getCredentialAsync(a, req, new CancellationSignal(), main,
      new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
        @Override public void onResult(GetCredentialResponse r) {
          Credential c = r.getCredential();
          if (c instanceof CustomCredential && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
            try {
              GoogleIdTokenCredential g = GoogleIdTokenCredential.createFrom(c.getData());
              JSONObject o = new JSONObject();
              o.put("ok", true);
              o.put("token", g.getIdToken());
              o.put("email", g.getId());
              o.put("name", g.getDisplayName() == null ? "" : g.getDisplayName());
              send(a, o);
            } catch (Exception e) { fail(a, "parse", e.getMessage()); }
          } else fail(a, "tipo", c.getType());
        }
        @Override public void onError(GetCredentialException e) {
          String k = e instanceof GetCredentialCancellationException ? "cancel" : e instanceof NoCredentialException ? "sin-cuenta" : "error";
          fail(a, k, e.getType() + ": " + e.getMessage());
        }
      });
  }

  private static void fail(MainActivity a, String kind, String msg) {
    try {
      JSONObject o = new JSONObject();
      o.put("ok", false); o.put("error", kind); o.put("msg", msg == null ? "" : msg);
      send(a, o);
    } catch (Exception ignored) {}
  }

  private static void send(MainActivity a, JSONObject o) {
    a.js("window.__adtGoogle&&window.__adtGoogle(" + o.toString() + ")");
  }
}
