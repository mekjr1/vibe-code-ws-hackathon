import json
import boto3
import os
from datetime import datetime
import uuid
import base64

dynamodb = boto3.resource('dynamodb')
s3 = boto3.client('s3')
bedrock_agent = boto3.client('bedrock-agent')

documents_bucket = os.environ['DOCUMENTS_BUCKET']
knowledge_base_id = os.environ.get('KNOWLEDGE_BASE_ID', 'KB123456')

def handler(event, context):
    print(f"[DEBUG] Document manager event: {json.dumps(event)}")
    try:
        http_method = event['httpMethod']
        path = event['path']
        
        print(f"[DEBUG] HTTP method: {http_method}, Path: {path}")
        
        if path.endswith('/documents'):
            if http_method == 'GET':
                return get_documents()
        elif path.endswith('/upload'):
            if http_method == 'POST':
                body = json.loads(event['body'])
                return upload_document(body)
        elif '/documents/' in path:
            if http_method == 'DELETE':
                doc_key = path.split('/documents/')[-1]
                return delete_document(doc_key)
        else:
            return {
                'statusCode': 404,
                'headers': cors_headers(),
                'body': json.dumps({'error': 'Endpoint not found'})
            }
            
    except Exception as e:
        print(f"[ERROR] Document manager exception: {str(e)}")
        import traceback
        print(f"[ERROR] Document manager traceback: {traceback.format_exc()}")
        return {
            'statusCode': 500,
            'headers': cors_headers(),
            'body': json.dumps({'error': str(e), 'traceback': traceback.format_exc()})
        }

def get_documents():
    try:
        print("[DEBUG] Getting documents from S3")
        response = s3.list_objects_v2(Bucket=documents_bucket, Prefix='documents/')
        documents = []
        
        for obj in response.get('Contents', []):
            # Generate presigned URL for download
            download_url = s3.generate_presigned_url(
                'get_object',
                Params={'Bucket': documents_bucket, 'Key': obj['Key']},
                ExpiresIn=3600
            )
            
            documents.append({
                'key': obj['Key'],
                'fileName': obj['Key'].split('/')[-1],
                'size': obj['Size'],
                'lastModified': obj['LastModified'].isoformat(),
                'downloadUrl': download_url
            })
        
        print(f"[DEBUG] Found {len(documents)} documents")
        
        return {
            'statusCode': 200,
            'headers': cors_headers(),
            'body': json.dumps({'documents': documents})
        }
    except Exception as e:
        print(f"[ERROR] Error getting documents: {str(e)}")
        return {
            'statusCode': 500,
            'headers': cors_headers(),
            'body': json.dumps({'error': str(e)})
        }

def upload_document(body):
    try:
        file_name = body['fileName']
        file_content = base64.b64decode(body['fileContent'])
        content_type = body.get('contentType', 'application/octet-stream')
        
        print(f"[DEBUG] Uploading document: {file_name}, size: {len(file_content)} bytes")
        
        # Upload to S3
        key = f"documents/{datetime.now().strftime('%Y/%m/%d')}/{file_name}"
        s3.put_object(
            Bucket=documents_bucket,
            Key=key,
            Body=file_content,
            ContentType=content_type,
            Metadata={
                'uploaded_at': datetime.now().isoformat(),
                'original_name': file_name
            }
        )
        
        print(f"[DEBUG] Document uploaded to S3: {key}")
        
        # Trigger KB sync (in real implementation, this would sync with Bedrock KB)
        sync_with_knowledge_base(key)
        
        return {
            'statusCode': 201,
            'headers': cors_headers(),
            'body': json.dumps({
                'message': 'Document uploaded successfully',
                'key': key
            })
        }
    except Exception as e:
        print(f"[ERROR] Error uploading document: {str(e)}")
        return {
            'statusCode': 500,
            'headers': cors_headers(),
            'body': json.dumps({'error': str(e)})
        }

def delete_document(doc_key):
    try:
        print(f"[DEBUG] Deleting document: {doc_key}")
        
        # Delete from S3
        s3.delete_object(Bucket=documents_bucket, Key=doc_key)
        
        # Remove from KB (in real implementation)
        remove_from_knowledge_base(doc_key)
        
        print(f"[DEBUG] Document deleted: {doc_key}")
        
        return {
            'statusCode': 200,
            'headers': cors_headers(),
            'body': json.dumps({'message': 'Document deleted successfully'})
        }
    except Exception as e:
        print(f"[ERROR] Error deleting document: {str(e)}")
        return {
            'statusCode': 500,
            'headers': cors_headers(),
            'body': json.dumps({'error': str(e)})
        }

def sync_with_knowledge_base(s3_key):
    # In a real implementation, this would:
    # 1. Create a data source in Bedrock KB pointing to the S3 object
    # 2. Trigger ingestion job
    # For now, we'll just log it
    print(f"[DEBUG] Syncing {s3_key} with Knowledge Base {knowledge_base_id}")
    
    # Example of what real implementation would look like:
    # try:
    #     bedrock_agent.start_ingestion_job(
    #         knowledgeBaseId=knowledge_base_id,
    #         dataSourceId='your-data-source-id'
    #     )
    # except Exception as e:
    #     print(f"[ERROR] KB sync failed: {str(e)}")
    
def remove_from_knowledge_base(s3_key):
    # In a real implementation, this would remove the document from KB
    print(f"[DEBUG] Removing {s3_key} from Knowledge Base {knowledge_base_id}")

def cors_headers():
    return {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
    }