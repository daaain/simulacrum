---
"@simulacrum/auth0-simulator": patch
---

The login page and the `web_message` response no longer write request parameters into their scripts as they are. A `client_id`, `redirect_uri`, `audience`, `state` or `nonce` containing a quote or `</script>` could end the script and run its own on the simulator's origin. These values are now escaped, and the page behaves the same for ordinary ones.
