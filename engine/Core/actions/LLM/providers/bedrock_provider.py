import boto3
import json

def execute_bedrock_call(node_data: dict) -> dict:
    access_key = node_data.get("awsAccessKeyId", "")
    secret_key = node_data.get("awsSecretAccessKey", "")
    region = node_data.get("awsRegion", "us-east-1")
    
    prompt = node_data.get("prompt", "")
    model_id = node_data.get("model", "anthropic.claude-3-sonnet-20240229-v1:0")
    
    try:
        session_kwargs = {"region_name": region}
        if access_key and secret_key:
            session_kwargs["aws_access_key_id"] = access_key
            session_kwargs["aws_secret_access_key"] = secret_key
            
        session = boto3.Session(**session_kwargs)
        client = session.client("bedrock-runtime")
        
        body = json.dumps({
            "anthropic_version": "bedrock-2023-05-31",
            "max_tokens": 1024,
            "system": node_data.get("systemPrompt", "You are a helpful assistant."),
            "messages": [
                {"role": "user", "content": prompt}
            ]
        })
        
        response = client.invoke_model(
            modelId=model_id,
            body=body,
            contentType="application/json",
            accept="application/json"
        )
        
        response_body = json.loads(response.get("body").read())
        return {"success": True, "output": response_body.get("content", [{}])[0].get("text", "Success")}
    except Exception as e:
        return {"error": str(e)}
