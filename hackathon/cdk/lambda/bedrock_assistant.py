import json
import boto3
import os
from decimal import Decimal
from datetime import datetime, timedelta
import uuid

dynamodb = boto3.resource('dynamodb')
bedrock = boto3.client('bedrock-runtime')

loans_table = dynamodb.Table(os.environ['LOANS_TABLE'])
payments_table = dynamodb.Table(os.environ['PAYMENTS_TABLE'])
sales_table = dynamodb.Table(os.environ['SALES_TABLE'])
crops_table = dynamodb.Table(os.environ['CROPS_TABLE'])

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def handler(event, context):
    print(f"[DEBUG] Event: {json.dumps(event)}")  
    try:
        body = json.loads(event['body'])
        user_question = body.get('question', '')
        
        # Extract user ID from headers or body, fallback to IP-based ID
        user_id = body.get('userId')
        if not user_id:
            # Use source IP as user identifier for demo
            source_ip = event.get('requestContext', {}).get('identity', {}).get('sourceIp', 'unknown')
            user_id = f"user-{source_ip.replace('.', '-')}"
        
        print(f"[DEBUG] User question: {user_question}")
        print(f"[DEBUG] User ID: {user_id}")
        
        print(f"[DEBUG] User question: {user_question}")
        print(f"[DEBUG] User ID: {user_id}")
        
        # Get user's financial data
        financial_context = get_user_financial_context(user_id)
        print(f"[DEBUG] Financial context: {financial_context}")
        
        # Generate response using Bedrock
        response = generate_bedrock_response(user_question, financial_context)
        print(f"[DEBUG] Bedrock response: {response}")
        
        # Handle different response types
        if isinstance(response, dict) and response.get('type') == 'chart':
            print(f"[DEBUG] Chart response detected: {response}")
            result = {
                'response': response['message'],
                'chart': response['chart_config'],
                'context': financial_context
            }
            print(f"[DEBUG] Final chart result: {result}")
        else:
            print(f"[DEBUG] Text response: {response}")
            result = {
                'response': response,
                'context': financial_context
            }
        
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
            },
            'body': json.dumps(result, default=decimal_default)
        }
        
    except Exception as e:
        print(f"[ERROR] Exception in handler: {str(e)}")
        print(f"[ERROR] Exception type: {type(e)}")
        import traceback
        print(f"[ERROR] Traceback: {traceback.format_exc()}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
            },
            'body': json.dumps({'error': str(e), 'traceback': traceback.format_exc()})
        }

def get_user_financial_context(user_id):
    # Get user's financial data for context
    loans_response = loans_table.query(
        KeyConditionExpression='userId = :userId',
        ExpressionAttributeValues={':userId': user_id}
    )
    loans = loans_response.get('Items', [])
    
    sales_response = sales_table.query(
        KeyConditionExpression='userId = :userId',
        ExpressionAttributeValues={':userId': user_id},
        ScanIndexForward=False,
        Limit=6
    )
    sales = sales_response.get('Items', [])
    
    crops_response = crops_table.query(
        KeyConditionExpression='userId = :userId',
        ExpressionAttributeValues={':userId': user_id}
    )
    crops = crops_response.get('Items', [])
    
    # Calculate key metrics
    total_debt = sum(Decimal(str(loan.get('balance', 0))) for loan in loans)
    total_credit_line = sum(Decimal(str(loan.get('creditLine', 0))) for loan in loans)
    recent_revenue = sum(Decimal(str(sale.get('totalRevenue', 0))) for sale in sales)
    recent_expenses = sum(Decimal(str(sale.get('expenses', 0))) for sale in sales)
    
    return {
        'totalDebt': float(total_debt),
        'totalCreditLine': float(total_credit_line),
        'availableCredit': float(total_credit_line - total_debt),
        'recentRevenue': float(recent_revenue),
        'recentExpenses': float(recent_expenses),
        'profit': float(recent_revenue - recent_expenses),
        'loans': [dict(loan) for loan in loans],
        'sales': [dict(sale) for sale in sales],
        'crops': [dict(crop) for crop in crops]
    }

def generate_bedrock_response(question, financial_context):
    # Define tools for chart generation
    tools = [
        {
            "name": "create_chart",
            "description": "Crea gráficas financieras basadas en los datos del usuario",
            "input_schema": {
                "type": "object",
                "properties": {
                    "chart_type": {
                        "type": "string",
                        "enum": ["line", "bar", "pie"],
                        "description": "Tipo de gráfica: line (línea), bar (barras), pie (circular)"
                    },
                    "data_source": {
                        "type": "string",
                        "enum": ["debt_history", "revenue_expenses", "sales_by_month", "payment_history"],
                        "description": "Fuente de datos para la gráfica"
                    },
                    "title": {
                        "type": "string",
                        "description": "Título de la gráfica"
                    },
                    "time_period": {
                        "type": "string",
                        "enum": ["3_months", "6_months", "12_months"],
                        "description": "Período de tiempo a mostrar"
                    }
                },
                "required": ["chart_type", "data_source", "title"]
            }
        }
    ]
    
    system_prompt = f"""Eres un asistente financiero especializado en el sector agrícola mexicano llamado AGRICRÉDITO Assistant.
    
    Ayudas a productores agrícolas con:
    - Consultas sobre deuda, pagos, ingresos
    - Creación de gráficas financieras dinámicas
    - Recomendaciones y proyecciones
    
    Datos financieros actuales:
    - Deuda total: ${financial_context['totalDebt']:,.2f} MXN
    - Crédito disponible: ${financial_context['availableCredit']:,.2f} MXN
    - Ingresos recientes: ${financial_context['recentRevenue']:,.2f} MXN
    - Gastos recientes: ${financial_context['recentExpenses']:,.2f} MXN
    
    Cuando el usuario pida gráficas, usa la herramienta create_chart.
    Responde siempre en español de manera clara y práctica."""
    
    request_body = {
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 1500,
        "system": system_prompt,
        "tools": tools,
        "messages": [
            {
                "role": "user",
                "content": question
            }
        ]
    }
    
    try:
        print(f"[DEBUG] Calling Bedrock with request: {json.dumps(request_body, indent=2)}")
        response = bedrock.invoke_model(
            modelId='anthropic.claude-3-sonnet-20240229-v1:0',
            body=json.dumps(request_body)
        )
        
        response_body = json.loads(response['body'].read())
        print(f"[DEBUG] Bedrock response body: {json.dumps(response_body, indent=2)}")
        
        # Handle tool use and text responses
        text_response = ""
        tool_result = None
        
        if response_body.get('content'):
            for content in response_body['content']:
                print(f"[DEBUG] Processing content: {content}")
                if content['type'] == 'tool_use':
                    print(f"[DEBUG] Tool use detected: {content}")
                    tool_result = handle_tool_use(content, financial_context)
                    print(f"[DEBUG] Tool result: {tool_result}")
                elif content['type'] == 'text':
                    text_response += content['text']
        
        # If we have a tool result (chart), return it with any text
        if tool_result and tool_result.get('type') == 'chart':
            return {
                'type': 'chart',
                'chart_config': tool_result['chart_config'],
                'message': text_response or tool_result.get('message', 'Gráfica generada')
            }
        
        # Return text response or fallback
        return text_response or "Lo siento, no pude procesar tu solicitud."
        
    except Exception as e:
        print(f"[ERROR] Bedrock error: {str(e)}")
        import traceback
        print(f"[ERROR] Bedrock traceback: {traceback.format_exc()}")
        return generate_fallback_response(question, financial_context)

def handle_tool_use(tool_content, financial_context):
    """Handle tool use requests from Claude"""
    print(f"[DEBUG] handle_tool_use called with: {tool_content}")
    tool_name = tool_content['name']
    tool_input = tool_content['input']
    
    print(f"[DEBUG] Tool name: {tool_name}")
    print(f"[DEBUG] Tool input: {tool_input}")
    
    if tool_name == 'create_chart':
        print(f"[DEBUG] Creating chart with input: {tool_input}")
        chart_data = generate_chart_data(tool_input, financial_context)
        print(f"[DEBUG] Generated chart data: {chart_data}")
        result = {
            'type': 'chart',
            'chart_config': chart_data,
            'message': f"He creado la gráfica '{tool_input['title']}' con tus datos financieros."
        }
        print(f"[DEBUG] Tool use result: {result}")
        return result
    
    print(f"[DEBUG] Tool not available: {tool_name}")
    return "Herramienta no disponible."

def generate_chart_data(tool_input, financial_context):
    """Generate chart data based on tool input"""
    print(f"[DEBUG] generate_chart_data called with: {tool_input}")
    chart_type = tool_input['chart_type']
    data_source = tool_input['data_source']
    title = tool_input['title']
    time_period = tool_input.get('time_period', '6_months')
    
    print(f"[DEBUG] Chart type: {chart_type}, Data source: {data_source}, Title: {title}, Period: {time_period}")
    
    # Generate data based on source
    if data_source == 'debt_history':
        data = generate_debt_history_data(financial_context, time_period)
    elif data_source == 'revenue_expenses':
        data = generate_revenue_expenses_data(financial_context, time_period)
    elif data_source == 'sales_by_month':
        data = generate_sales_data(financial_context, time_period)
    else:
        print(f"[DEBUG] Unknown data source: {data_source}")
        data = []
    
    print(f"[DEBUG] Generated data: {data}")
    
    result = {
        'type': chart_type,
        'title': title,
        'data': data,
        'xAxis': 'month',
        'yAxis': 'value'
    }
    
    print(f"[DEBUG] Chart config result: {result}")
    return result

def generate_debt_history_data(financial_context, time_period):
    """Generate debt history data"""
    months = 6 if time_period == '6_months' else 12
    current_debt = financial_context['totalDebt']
    
    data = []
    for i in range(months):
        month_date = datetime.now() - timedelta(days=30*i)
        debt_amount = current_debt + (i * 15000)  # Simulate decreasing debt
        data.append({
            'month': month_date.strftime('%Y-%m'),
            'value': debt_amount
        })
    
    return list(reversed(data))

def generate_revenue_expenses_data(financial_context, time_period):
    """Generate revenue vs expenses data"""
    months = 6 if time_period == '6_months' else 12
    
    data = []
    for i in range(months):
        month_date = datetime.now() - timedelta(days=30*i)
        revenue = financial_context['recentRevenue'] / 6 + (i * 5000)
        expenses = financial_context['recentExpenses'] / 6 + (i * 3000)
        
        data.append({
            'month': month_date.strftime('%Y-%m'),
            'revenue': revenue,
            'expenses': expenses
        })
    
    return list(reversed(data))

def generate_sales_data(financial_context, time_period):
    """Generate sales data"""
    months = 6 if time_period == '6_months' else 12
    
    data = []
    for i in range(months):
        month_date = datetime.now() - timedelta(days=30*i)
        sales = (financial_context['recentRevenue'] / 6) + (i * 2000)
        
        data.append({
            'month': month_date.strftime('%Y-%m'),
            'value': sales
        })
    
    return list(reversed(data))

def generate_fallback_response(question, financial_context):
    """Generate a simple response based on keywords if Bedrock is unavailable"""
    question_lower = question.lower()
    
    if 'gráfica' in question_lower or 'gráfico' in question_lower:
        return {
            'type': 'chart',
            'chart_config': {
                'type': 'line',
                'title': 'Evolución de la Deuda',
                'data': generate_debt_history_data(financial_context, '6_months'),
                'xAxis': 'month',
                'yAxis': 'value'
            },
            'message': 'Aquí tienes una gráfica de la evolución de tu deuda.'
        }
    
    if 'deuda' in question_lower or 'debo' in question_lower:
        return f"Tu deuda total actual es de ${financial_context['totalDebt']:,.2f} MXN. Tienes disponible ${financial_context['availableCredit']:,.2f} MXN en tu línea de crédito."
    
    return f"Hola, soy tu asistente financiero de AGRICRÉDITO. Actualmente tienes una deuda de ${financial_context['totalDebt']:,.2f} MXN y ${financial_context['availableCredit']:,.2f} MXN disponibles. ¿En qué puedo ayudarte específicamente?"