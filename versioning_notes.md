# Versioning Notes

## Notes:

### save_project_to_s3 lambda function
- The lambda function recieves the user_id, project_id, save_type (patch or snapshot) and the code
- The lambda function stores the code file into the S3 bucket under the user and project
- The code file is sent to the lambda function as a base64 encoded string and decoded in the lambda function
- Based on the save_type the file is saved under /snapshot or /patch

## Progress
- Created s3 bucket
- Created lambda with S3 execution full access permissions
