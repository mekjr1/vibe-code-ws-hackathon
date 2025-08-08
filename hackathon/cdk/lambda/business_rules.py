import json
import boto3
import os
from decimal import Decimal
from datetime import datetime
import uuid

dynamodb = boto3.resource('dynamodb')
s3 = boto3.client('s3')

rules_table = dynamodb.Table(os.environ['RULES_TABLE'])
documents_bucket = os.environ['DOCUMENTS_BUCKET']

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def handler(event, context):
    print(f"[DEBUG] Business rules handler event: {json.dumps(event)}")
    try:
        http_method = event['httpMethod']
        path = event['path']
        
        print(f"[DEBUG] HTTP method: {http_method}, Path: {path}")
        
        # Extract user ID and role from JWT token
        user_id = 'bank-manager-123'  # Fixed for testing
        user_role = 'bank_manager'  # Fixed for testing
        
        print(f"[DEBUG] User ID: {user_id}, Role: {user_role}")
        
        # Check if user has bank manager role
        if user_role != 'bank_manager':
            return {
                'statusCode': 403,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
                },
                'body': json.dumps({'error': 'Access denied. Bank manager role required.'})
            }
        
        if http_method == 'GET':
            return get_business_rules()
        elif http_method == 'POST':
            body = json.loads(event['body']) if event.get('body') else {}
            return create_business_rule(user_id, body)
        elif http_method == 'PUT':
            body = json.loads(event['body']) if event.get('body') else {}
            rule_id = event['pathParameters']['id'] if event.get('pathParameters') else None
            return update_business_rule(user_id, rule_id, body)
        elif http_method == 'DELETE':
            rule_id = event['pathParameters']['id'] if event.get('pathParameters') else None
            return delete_business_rule(rule_id)
            
    except Exception as e:
        print(f"[ERROR] Business rules handler exception: {str(e)}")
        import traceback
        print(f"[ERROR] Business rules handler traceback: {traceback.format_exc()}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({'error': str(e), 'traceback': traceback.format_exc()})
        }

def get_business_rules():
    """Get all business rules"""
    print(f"[DEBUG] Getting all business rules")
    
    try:
        response = rules_table.scan()
        rules = response.get('Items', [])
        
        print(f"[DEBUG] Found {len(rules)} business rules")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'rules': rules,
                'count': len(rules)
            }, default=decimal_default)
        }
        
    except Exception as e:
        print(f"[ERROR] Error getting business rules: {str(e)}")
        raise e

def create_business_rule(user_id, body):
    """Create a new business rule"""
    print(f"[DEBUG] Creating business rule with body: {body}")
    
    rule_id = str(uuid.uuid4())
    rule_type = body.get('type', 'general')  # lending, risk_assessment, qa, general
    title = body.get('title', '')
    description = body.get('description', '')
    content = body.get('content', '')
    category = body.get('category', 'general')
    priority = body.get('priority', 'medium')
    status = 'active'
    
    # Store document in S3 if content is large
    document_key = None
    if len(content) > 1000:  # Store large content in S3
        document_key = f"business-rules/{rule_id}.md"
        s3.put_object(
            Bucket=documents_bucket,
            Key=document_key,
            Body=content,
            ContentType='text/markdown'
        )
        print(f"[DEBUG] Stored large content in S3: {document_key}")
    
    rule = {
        'ruleId': rule_id,
        'type': rule_type,
        'title': title,
        'description': description,
        'content': content if len(content) <= 1000 else '',
        'documentKey': document_key,
        'category': category,
        'priority': priority,
        'status': status,
        'createdBy': user_id,
        'createdAt': datetime.now().isoformat(),
        'updatedAt': datetime.now().isoformat(),
        'version': 1
    }
    
    rules_table.put_item(Item=rule)
    print(f"[DEBUG] Created business rule: {rule_id}")
    
    return {
        'statusCode': 201,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
            'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
        },
        'body': json.dumps({
            'message': 'Business rule created successfully',
            'ruleId': rule_id,
            'rule': rule
        }, default=decimal_default)
    }

def update_business_rule(user_id, rule_id, body):
    """Update an existing business rule"""
    print(f"[DEBUG] Updating business rule {rule_id} with body: {body}")
    
    if not rule_id:
        return {
            'statusCode': 400,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({'error': 'Rule ID is required'})
        }
    
    # Get existing rule
    try:
        response = rules_table.get_item(Key={'ruleId': rule_id})
        if 'Item' not in response:
            return {
                'statusCode': 404,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
                },
                'body': json.dumps({'error': 'Business rule not found'})
            }
        
        existing_rule = response['Item']
        
        # Update fields
        updated_rule = existing_rule.copy()
        updated_rule.update({
            'title': body.get('title', existing_rule.get('title')),
            'description': body.get('description', existing_rule.get('description')),
            'content': body.get('content', existing_rule.get('content')),
            'category': body.get('category', existing_rule.get('category')),
            'priority': body.get('priority', existing_rule.get('priority')),
            'status': body.get('status', existing_rule.get('status')),
            'updatedBy': user_id,
            'updatedAt': datetime.now().isoformat(),
            'version': existing_rule.get('version', 1) + 1
        })
        
        # Handle large content storage
        content = updated_rule['content']
        if len(content) > 1000:
            document_key = f"business-rules/{rule_id}.md"
            s3.put_object(
                Bucket=documents_bucket,
                Key=document_key,
                Body=content,
                ContentType='text/markdown'
            )
            updated_rule['documentKey'] = document_key
            updated_rule['content'] = ''
            print(f"[DEBUG] Updated large content in S3: {document_key}")
        
        rules_table.put_item(Item=updated_rule)
        print(f"[DEBUG] Updated business rule: {rule_id}")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({
                'message': 'Business rule updated successfully',
                'rule': updated_rule
            }, default=decimal_default)
        }
        
    except Exception as e:
        print(f"[ERROR] Error updating business rule: {str(e)}")
        raise e

def delete_business_rule(rule_id):
    """Delete a business rule"""
    print(f"[DEBUG] Deleting business rule: {rule_id}")
    
    if not rule_id:
        return {
            'statusCode': 400,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({'error': 'Rule ID is required'})
        }
    
    try:
        # Get rule to check if document exists in S3
        response = rules_table.get_item(Key={'ruleId': rule_id})
        if 'Item' in response:
            rule = response['Item']
            document_key = rule.get('documentKey')
            
            # Delete document from S3 if exists
            if document_key:
                try:
                    s3.delete_object(Bucket=documents_bucket, Key=document_key)
                    print(f"[DEBUG] Deleted document from S3: {document_key}")
                except Exception as e:
                    print(f"[WARNING] Could not delete S3 document: {str(e)}")
        
        # Delete rule from DynamoDB
        rules_table.delete_item(Key={'ruleId': rule_id})
        print(f"[DEBUG] Deleted business rule: {rule_id}")
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
            },
            'body': json.dumps({'message': 'Business rule deleted successfully'})
        }
        
    except Exception as e:
        print(f"[ERROR] Error deleting business rule: {str(e)}")
        raise e