import { describe, it, expect } from "vitest";
import { runInNewContext } from "node:vm";
import { webMessage } from "../src/views/web-message.ts";
import { loginView } from "../src/views/login.ts";

// a request parameter that would end the page's script and start its own
let hostile = `"</script><script>alert(1)</script>`;

// a script ends at the first "</script", wherever it is, so that is what must not get through
let scriptTags = (html: string) => html.match(/<\/script/gi)?.length ?? 0;

describe("web_message response", () => {
  let render = (values: { state?: string; nonce?: string }) =>
    webMessage({
      code: "the-code",
      redirect_uri: "https://app.example/callback",
      state: "s",
      nonce: "n",
      ...values,
    });

  it("keeps a hostile state inside its script", () => {
    let html = render({ state: hostile });

    expect(scriptTags(html)).toBe(scriptTags(render({})));
    expect(html).not.toContain(hostile);
  });

  it("keeps a hostile nonce inside its attribute", () => {
    let html = render({ nonce: hostile });

    expect(scriptTags(html)).toBe(scriptTags(render({})));
    expect(html).not.toContain(hostile);
  });

  it("posts the state and code as they were given", () => {
    let script = /<script\b[^>]*>([\s\S]*?)<\/script>/.exec(render({ state: hostile }))?.[1];
    let posted: unknown;
    runInNewContext(script ?? "", {
      parent: { postMessage: (message: unknown) => (posted = message) },
      document: {},
    });

    expect(posted).toEqual({
      type: "authorization_response",
      response: { code: "the-code", state: hostile },
    });
  });
});

describe("login page", () => {
  let render = (values: { clientID?: string; redirectUri?: string; audience?: string }) =>
    loginView({
      domain: "localhost:4400",
      scope: "openid profile email offline_access",
      clientID: "client",
      redirectUri: "https://app.example/callback",
      audience: "https://api.example",
      loginFailed: false,
      ...values,
    });

  it.each(["clientID", "redirectUri", "audience"])(
    "keeps a hostile %s inside its script",
    (key) => {
      let html = render({ [key]: hostile });

      expect(scriptTags(html)).toBe(scriptTags(render({})));
      expect(html).not.toContain(hostile);
    },
  );
});
