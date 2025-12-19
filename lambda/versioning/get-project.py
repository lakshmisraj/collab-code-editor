import json
import boto3
import os

dynamodb = boto3.resource("dynamodb")
table = dynamodb.Table("project")

def lambda_handler(event, context):
    # Read sessionId from query string
    session_id = event.get("queryStringParameters", {}).get("sessionId")

    if not session_id:
        return {
            "statusCode": 400,
            "body": json.dumps({"error": "Missing sessionId"})
        }

    try:
        response = table.get_item(Key={"sessionId": session_id})
        exists = "Item" in response

        return {
            "statusCode": 200,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*"
            },
            "body": json.dumps({"exists": exists})
        }

    except Exception as e:
        return {
            "statusCode": 500,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*"
            },
            "body": json.dumps({"error": str(e)})
        }
