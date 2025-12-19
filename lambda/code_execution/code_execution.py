import urllib.request
import json

EC2_PRIVATE_IP = "172.31.77.88"
EC2_PORT = 8080
EC2_URL = f"http://{EC2_PRIVATE_IP}:{EC2_PORT}/execute"

def lambda_handler(event, context):
    try:
        # Parse incoming request from API Gateway
        body = event.get("body")
        if isinstance(body, str):
            body = json.loads(body)

        print("body :", body)

        code = body.get("input")
        if not code:
            return respond(400, {"error": "No code provided"})
        
        print("code :", code)

        # Send the code to EC2
        payload = json.dumps({"code": code}).encode("utf-8")
        req = urllib.request.Request(
            EC2_URL,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST"
        )

        # Timeout ensures Lambda doesn’t hang forever
        with urllib.request.urlopen(req, timeout=10) as res:
            ec2_response = json.loads(res.read())

        return respond(200, ec2_response)

    except Exception as e:
        print("Lambda error:", str(e))
        return respond(500, {"error": "Execution failed", "message": str(e)})


def respond(status_code, body):
    return {
        "statusCode": status_code,
        "headers": {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Allow-Methods": "OPTIONS,POST"
        },
        "body": json.dumps(body)
    }