import base64
import json
import time
import boto3

dynamodb = boto3.client("dynamodb")
TABLE_NAME = "project"

def lambda_handler(event, context):
    try:
        raw_body = event.get("body", "")

        if event.get("isBase64Encoded"):
            raw_body = base64.b64decode(raw_body).decode("utf-8")

        body = json.loads(raw_body or "{}")

        session_id = body.get("session_id")
        username = body.get("username")

        if not session_id or not username:
            return response(400, "session_id and username are required")

        now = int(time.time() * 1000)

        # Create item if not exists
        dynamodb.update_item(
            TableName=TABLE_NAME,
            Key={"id": {"S": session_id}},
            UpdateExpression="""
                SET
                  owner_id = if_not_exists(owner_id, :owner),
                  created_at = if_not_exists(created_at, :created),
                  collaborators = if_not_exists(collaborators, :empty)
            """,
            ExpressionAttributeValues={
                ":owner": {"S": username},
                ":created": {"N": str(now)},
                ":empty": {"L": []}
            }
        )

        # Fetch item
        item = dynamodb.get_item(
            TableName=TABLE_NAME,
            Key={"id": {"S": session_id}},
            ConsistentRead=True
        )["Item"]

        owner_id = item["owner_id"]["S"]
        collaborators = [x["S"] for x in item["collaborators"]["L"]]

        if username != owner_id and username not in collaborators:
            dynamodb.update_item(
                TableName=TABLE_NAME,
                Key={"id": {"S": session_id}},
                UpdateExpression="SET collaborators = list_append(collaborators, :u)",
                ExpressionAttributeValues={
                    ":u": {"L": [{"S": username}]}
                }
            )
            collaborators.append(username)

        return {
            "statusCode": 200,
            "headers": {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Headers": "Content-Type",
                "Access-Control-Allow-Methods": "POST,OPTIONS"
            },
            "body": json.dumps({
                "id": session_id,
                "owner_id": owner_id,
                "collaborators": collaborators
            })
        }

    except Exception as e:
        print("ERROR:", e)
        return response(500, "Internal server error")


def response(status, message):
    return {
        "statusCode": status,
        "headers": {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Allow-Methods": "POST,OPTIONS"
        },
        "body": json.dumps({"message": message})
    }
