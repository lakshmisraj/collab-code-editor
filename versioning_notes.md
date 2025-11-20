# Versioning Notes

## Notes:

### save_project_to_s3 lambda function
1. The lambda function stores the code file into the S3 bucket under the user and project
2. The code file is sent to the lambda function as a base64 encoded string and decoded in the lambda function
3. The user_id of the user and the project_id of the project are also recieved as params to the lambda function
4. The code file is stored as user/{user_id}/project/{project_id}/{timestamp}.bin

## Progress
1. Created s3 bucket
2. Created lambda with S3 execution full access permissions
