## Code execution

1. A flask application is hosted on an EC2 instance. The lambda function takes in the input code block and makes a POST request to `/execute` endpoint of the flask server.

2. The lambda function associated with code execution, and the EC2 instance are on the same VPC, therefore only the lambda function will be able to make requests to the flask application.

3. The flask app, creates a temporary python file, pastes the code, executes it, and returns the output or stderr.

### Fixes

1. Flask app was running on development server, so we switched to a production server using gunicorn which spawned 4 working processes.