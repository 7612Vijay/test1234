# GCS File Upload

A browser page for the API's `POST /upload_gcs` endpoint.

## Run locally

Install dependencies with `npm install`, then run `npm run dev`. Set `VITEAPIURL` in `.env` to the complete upload endpoint URL. `.env` is ignored by Git; use `.env.example` as a template. Enter the API key in the page when uploading; do not put it in a frontend environment variable.

For Vercel, set `VITEAPIURL` in the project's Environment Variables and redeploy. Use an HTTPS API URL. Vite embeds this value in public browser code, so it is suitable for the endpoint URL but not secrets. The API must allow the deployed page's origin through CORS and allow the `X-API-Key` request header.

## Deploy to Cloud Run

Build and deploy the container from a Google Cloud project with Cloud Build and Cloud Run enabled. Replace the project, Artifact Registry repository, region, and API URL with your values:

```sh
gcloud builds submit --tag REGION-docker.pkg.dev/PROJECT_ID/REPOSITORY/gcs-file-upload
gcloud run deploy gcs-file-upload \
  --image REGION-docker.pkg.dev/PROJECT_ID/REPOSITORY/gcs-file-upload \
  --region REGION \
  --set-env-vars VITEAPIURL=https://your-api-domain.example/upload_gcs
```

The container listens on the port provided by Cloud Run. Set `VITEAPIURL` as a Cloud Run environment variable; the server provides it to the browser at runtime, so it is not necessary to rebuild the image to change the endpoint. This URL is public in the browser and must not contain credentials. Enter the API key in the page when uploading. Configure the API's CORS policy to allow the Cloud Run service URL and the `X-API-Key` header.

## Large-file behavior

The browser sends the selected `File` as multipart form data and reports upload-byte progress. It does not read the entire file into JavaScript memory. The API accepts a single request; this frontend cannot resume interrupted uploads. The API server and every proxy in front of it must allow the full request size and long upload duration for files up to 10 GB.

Configure `.env` with your API's upload endpoint. The API must serve HTTPS for use from a Vercel HTTPS page; do not send a production API key over unencrypted HTTP.
