import json
import boto3
import os
from decimal import Decimal
from datetime import datetime, timedelta
import uuid

dynamodb = boto3.resource('dynamodb')
loans_table = dynamodb.Table(os.environ['LOANS_TABLE'])
payments_table = dynamodb.Table(os.environ['PAYMENTS_TABLE'])
sales_table = dynamodb.Table(os.environ['SALES_TABLE'])
crops_table = dynamodb.Table(os.environ['CROPS_TABLE'])

def decimal_default(obj):
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError

def handler(event, context):
    print(f"[DEBUG] Financial handler event: {json.dumps(event)}")
    try:
        http_method = event['httpMethod']
        path = event['path']
        
        print(f"[DEBUG] HTTP method: {http_method}, Path: {path}")
        
        # Extract user ID from request
        user_id = None
        
        # Try to get user ID from query parameters
        if event.get('queryStringParameters'):
            user_id = event['queryStringParameters'].get('userId')
        
        # Try to get user ID from body for POST requests
        if not user_id and http_method == 'POST' and event.get('body'):
            body = json.loads(event['body'])
            user_id = body.get('userId')
        
        # Fallback to IP-based user ID
        if not user_id:
            source_ip = event.get('requestContext', {}).get('identity', {}).get('sourceIp', 'unknown')
            user_id = f"user-{source_ip.replace('.', '-')}"
        
        # Special case for test endpoint
        if path == '/test':
            user_id = 'test-user-123'
            
        print(f"[DEBUG] Using user ID: {user_id}")
        
        if http_method == 'GET':
            print(f"[DEBUG] Getting financial data for user: {user_id}")
            result = get_financial_data(user_id)
            print(f"[DEBUG] Financial data result: {result}")
            return result
        elif http_method == 'POST':
            body = json.loads(event['body']) if event.get('body') else {}
            print(f"[DEBUG] Creating sample data with body: {body}")
            result = create_sample_data(user_id, body)
            print(f"[DEBUG] Sample data creation result: {result}")
            return result
            
    except Exception as e:
        print(f"[ERROR] Financial handler exception: {str(e)}")
        import traceback
        print(f"[ERROR] Financial handler traceback: {traceback.format_exc()}")
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
                'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
            },
            'body': json.dumps({'error': str(e), 'event': event, 'traceback': traceback.format_exc()})
        }

def get_financial_data(user_id):
    # Get loans
    loans_response = loans_table.query(
        KeyConditionExpression='userId = :userId',
        ExpressionAttributeValues={':userId': user_id}
    )
    loans = loans_response.get('Items', [])
    
    # Get recent payments
    payments = []
    for loan in loans:
        payments_response = payments_table.query(
            KeyConditionExpression='loanId = :loanId',
            ExpressionAttributeValues={':loanId': loan['loanId']},
            ScanIndexForward=False,
            Limit=10
        )
        payments.extend(payments_response.get('Items', []))
    
    # Get sales data
    sales_response = sales_table.query(
        KeyConditionExpression='userId = :userId',
        ExpressionAttributeValues={':userId': user_id},
        ScanIndexForward=False,
        Limit=12
    )
    sales = sales_response.get('Items', [])
    
    # Get crops
    crops_response = crops_table.query(
        KeyConditionExpression='userId = :userId',
        ExpressionAttributeValues={':userId': user_id}
    )
    crops = crops_response.get('Items', [])
    
    # Calculate summary metrics
    total_debt = sum(Decimal(str(loan.get('balance', 0))) for loan in loans)
    total_credit_line = sum(Decimal(str(loan.get('creditLine', 0))) for loan in loans)
    next_payment = min((loan.get('nextPaymentDate', '9999-12-31') for loan in loans), default=None)
    next_payment_amount = sum(Decimal(str(loan.get('nextPaymentAmount', 0))) for loan in loans if loan.get('nextPaymentDate') == next_payment)
    
    # Generate debt history (last 12 months)
    debt_history = generate_debt_history(loans, payments)
    
    # Generate revenue vs expenses
    revenue_expenses = generate_revenue_expenses(sales, payments)
    
    return {
        'statusCode': 200,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
            'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
        },
        'body': json.dumps({
            'summary': {
                'totalDebt': float(total_debt),
                'totalCreditLine': float(total_credit_line),
                'availableCredit': float(total_credit_line - total_debt),
                'nextPaymentDate': next_payment,
                'nextPaymentAmount': float(next_payment_amount)
            },
            'loans': loans,
            'payments': payments[:10],
            'sales': sales,
            'crops': crops,
            'charts': {
                'debtHistory': debt_history,
                'revenueExpenses': revenue_expenses
            }
        }, default=decimal_default)
    }

def create_sample_data(user_id, body):
    # Create sample loan
    loan_id = str(uuid.uuid4())
    loan = {
        'userId': user_id,
        'loanId': loan_id,
        'creditLine': Decimal('500000'),
        'balance': Decimal('350000'),
        'interestRate': Decimal('12.5'),
        'nextPaymentDate': '2024-02-15',
        'nextPaymentAmount': Decimal('25000'),
        'cropType': 'Tomate',
        'createdAt': datetime.now().isoformat()
    }
    loans_table.put_item(Item=loan)
    
    # Create sample payments
    for i in range(6):
        payment_date = (datetime.now() - timedelta(days=30*i)).strftime('%Y-%m-%d')
        payment = {
            'loanId': loan_id,
            'paymentDate': payment_date,
            'amount': Decimal('25000'),
            'type': 'monthly_payment',
            'createdAt': datetime.now().isoformat()
        }
        payments_table.put_item(Item=payment)
    
    # Create sample sales
    for i in range(12):
        sale_date = (datetime.now() - timedelta(days=30*i)).strftime('%Y-%m-%d')
        sale = {
            'userId': user_id,
            'saleDate': sale_date,
            'cropType': 'Tomate',
            'quantity': Decimal('1000'),
            'pricePerKg': Decimal('15.50'),
            'totalRevenue': Decimal('15500'),
            'expenses': Decimal('8000'),
            'profit': Decimal('7500'),
            'createdAt': datetime.now().isoformat()
        }
        sales_table.put_item(Item=sale)
    
    # Create sample crop
    crop = {
        'userId': user_id,
        'cropId': str(uuid.uuid4()),
        'cropType': 'Tomate',
        'plantingDate': '2024-01-01',
        'expectedHarvestDate': '2024-04-01',
        'hectares': Decimal('5'),
        'expectedYield': Decimal('50000'),
        'status': 'growing',
        'createdAt': datetime.now().isoformat()
    }
    crops_table.put_item(Item=crop)
    
    return {
        'statusCode': 201,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
            'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
        },
        'body': json.dumps({'message': 'Sample data created successfully'})
    }

def generate_debt_history(loans, payments):
    # Generate last 12 months of debt history
    history = []
    current_date = datetime.now()
    
    for i in range(12):
        month_date = current_date - timedelta(days=30*i)
        month_str = month_date.strftime('%Y-%m')
        
        # Simulate debt progression (decreasing over time)
        base_debt = sum(Decimal(str(loan.get('balance', 0))) for loan in loans)
        debt_amount = base_debt + Decimal(str(i * 10000))  # Higher debt in the past
        
        history.append({
            'month': month_str,
            'debt': float(debt_amount)
        })
    
    return list(reversed(history))

def generate_revenue_expenses(sales, payments):
    # Generate last 6 months of revenue vs expenses
    data = []
    current_date = datetime.now()
    
    for i in range(6):
        month_date = current_date - timedelta(days=30*i)
        month_str = month_date.strftime('%Y-%m')
        
        # Find sales for this month
        month_sales = [s for s in sales if s.get('saleDate', '').startswith(month_str)]
        revenue = sum(Decimal(str(s.get('totalRevenue', 0))) for s in month_sales)
        expenses = sum(Decimal(str(s.get('expenses', 0))) for s in month_sales)
        
        data.append({
            'month': month_str,
            'revenue': float(revenue),
            'expenses': float(expenses)
        })
    
    return list(reversed(data))