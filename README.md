# GCS File Upload

A browser page for the API's `POST /upload_gcs` endpoint.

## Run locally

Install dependencies with `npm install`, then run `npm run dev`. Set `VITEAPIURL` in `.env` to the API base URL; the app appends `/upload_gcs` automatically. Set `VITE_API_KEY` in `.env` for the `X-API-Key` header. `.env` is ignored by Git; use `.env.example` as a template.

**Security warning:** `VITE_API_KEY` is sent to the browser and can be read by every user of the page. It is not a secret, even when supplied through `.env` or Cloud Run environment variables. Do not use this approach for a private API key.

Use an HTTPS API URL when hosting the page over HTTPS. Browsers block requests from an HTTPS page to an HTTP API (mixed content). The API must allow the page's origin through CORS and allow the `X-API-Key` request header.

For Vercel, set `VITEAPIURL` and `VITE_API_KEY` in the project's Environment Variables and redeploy.

## Deploy to Cloud Run

Build and deploy the container from a Google Cloud project with Cloud Build and Cloud Run enabled. Replace the project, Artifact Registry repository, region, and API URL with your values:

```sh
gcloud builds submit --tag REGION-docker.pkg.dev/PROJECT_ID/REPOSITORY/gcs-file-upload
gcloud run deploy gcs-file-upload \
  --image REGION-docker.pkg.dev/PROJECT_ID/REPOSITORY/gcs-file-upload \
  --region REGION \
  --set-env-vars VITEAPIURL=https://your-api-domain.example,VITE_API_KEY=replace-with-your-api-key
```

The container listens on the port provided by Cloud Run. The server provides both environment variables to the browser at runtime, so it is not necessary to rebuild the image to change them. The API key will be publicly visible in the browser; use this only if that exposure is acceptable. Configure an HTTPS API endpoint and allow the Cloud Run service URL and the `X-API-Key` header in the API's CORS policy.

## Large-file behavior

The browser sends the selected `File` as multipart form data and reports upload-byte progress. It does not read the entire file into JavaScript memory. The API accepts a single request; this frontend cannot resume interrupted uploads. The API server and every proxy in front of it must allow the full request size and long upload duration for files up to 10 GB.

This frontend sends the file directly to the configured API and does not proxy it through Cloud Run. The API and every proxy in front of it must allow the full request size and long upload duration. The API must serve HTTPS when the page is hosted on an HTTPS origin.
