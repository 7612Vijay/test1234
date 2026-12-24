# GCS File Upload

A dependency-free browser page for the API's `POST /upload_gcs` endpoint.

## Run locally

Serve this folder with a static HTTP server (for example, VS Code Live Server), then open the served page. The API must allow the page's origin through CORS and allow the `X-API-Key` request header.

## Large-file behavior

The browser sends the selected `File` as multipart form data and reports upload-byte progress. It does not read the entire file into JavaScript memory. The API accepts a single request; this frontend cannot resume interrupted uploads. The API server and every proxy in front of it must allow the full request size and long upload duration for files up to 10 GB.

The configured API URL is `http://35.208.157.211:8000/upload_gcs`. Because it uses unencrypted HTTP, do not send a production API key over a public or untrusted network. Enable HTTPS for the API or place it behind a trusted HTTPS proxy before production use.
