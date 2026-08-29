from flask import Flask, jsonify, request, session, render_template_string
from flask_mysqldb import MySQL
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import random
from flask_mail import Mail, Message
from decimal import Decimal
from MySQLdb.cursors import DictCursor
import os
from flask_cors import CORS
from dotenv import load_dotenv
import requests
import secrets

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'hello')

app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'

CORS(app, supports_credentials=True, origins=["http://localhost:5173", "http://192.168.1.71:5173"])



app.config['MYSQL_HOST'] = os.environ.get('DB_HOST', 'database')
app.config['MYSQL_USER'] = os.environ.get('DB_USER', 'root')
app.config['MYSQL_PASSWORD'] = os.environ.get('DB_PASSWORD', '')
app.config['MYSQL_DB'] = os.environ.get('DB_NAME', 'mystoredb')

mysql = MySQL(app)



app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = os.environ.get('MAIL_USERNAME')
app.config['MAIL_PASSWORD'] = os.environ.get('MAIL_PASSWORD')
app.config['MAIL_DEFAULT_SENDER'] = os.environ.get('MAIL_USERNAME')

mail = Mail(app)

# Used to build the link inside verification emails (e.g. http://localhost:5173/verify-email/<token>)
app.config['FRONTEND_BASE_URL'] = os.environ.get('FRONTEND_BASE_URL', 'http://localhost:5173')

RECAPTCHA_SECRET_KEY = os.environ.get('RECAPTCHA_SECRET_KEY')


def verify_captcha(token):
    """Confirms a Google reCAPTCHA token with Google's servers. Returns False
    (blocking the request) if the key isn't configured, the token is missing,
    or Google rejects it - fails closed rather than silently skipping the check."""
    if not RECAPTCHA_SECRET_KEY or not token:
        return False
    try:
        response = requests.post(
            'https://www.google.com/recaptcha/api/siteverify',
            data={'secret': RECAPTCHA_SECRET_KEY, 'response': token},
            timeout=5
        )
        return response.json().get('success', False)
    except Exception as e:
        print(f"Captcha verification error: {e}")
        return False


def send_verification_email(to_email, username, token):
    """Sends the 'confirm your email' link. Wrapped in try/except so a
    mail-server hiccup can't turn into a crashed registration request - the
    account is already created in the DB by the time this runs; the user can
    always request a new link via /api/resend_verification."""
    try:
        verify_link = f"{app.config['FRONTEND_BASE_URL']}/verify-email/{token}"
        msg = Message("Verify your Niki's Shop account", recipients=[to_email])
        msg.html = f'''
            <p>Hi {username},</p>
            <p>Thanks for signing up for Niki's Shop. Please confirm your email address to activate your account:</p>
            <p><a href="{verify_link}">{verify_link}</a></p>
            <p>If you didn't create this account, you can ignore this email.</p>
        '''
        mail.send(msg)
    except Exception as e:
        print(f"Failed to send verification email: {e}")

def generate_customer_id():
    return str(random.randint(100000, 999999))

@app.route('/api/auth/check', methods=['GET'])
def check_auth():
    if 'customer_id' in session: 
        return jsonify({
            "authenticated": True,
            "user": session.get('user'),
            "customer_id": session.get('customer_id')
            }), 200
    return jsonify({
        "authenticated": False
        }), 200

@app.route('/api/login', methods=["POST"])
def login():
    data = request.get_json() or {}
    username = data.get("username")
    password = data.get("password")
    captcha_token = data.get("captcha_token")

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    if not verify_captcha(captcha_token):
        return jsonify({"error": "Captcha verification failed. Please try again."}), 400

    cursor = mysql.connection.cursor()
    cursor.execute('SELECT password, customer_id, email_verified FROM customers WHERE user_id = %s', [username])
    result = cursor.fetchone()
    cursor.close()
    if result and check_password_hash(result[0], password):
        if not result[2]:
            return jsonify({"error": "Please verify your email before logging in.", "unverified": True}), 403
        session["user"] = username
        session["customer_id"] = result[1]
        return jsonify({
            "message": "Login successful", "user": username, "customer_id": result[1]
            }), 200
    else:
        return jsonify({"error": "Username and Password are incorrect"}), 401

@app.route('/api/profile', methods=['GET'])
def profile():
    if 'user' not in session:
        return jsonify({"error": "Unauthorized"}), 401

    cursor = mysql.connection.cursor()
    cursor.execute('SELECT f_name, l_name, email FROM customers WHERE user_id = %s', [session['user']])
    user = cursor.fetchone()
    cursor.close()

    if not user:
        return jsonify({"error": "User not found"}), 404

    return jsonify({
        "first_name": user[0], 
        "last_name": user[1], 
        "email": user[2],
        "username": session.get('user')
        }), 200

@app.route('/api/edit_profile', methods=['POST'])
def edit_profile():
    if 'user' not in session:
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json() or {}
    action = data.get('action')
    user_id = session['user']

    if action == 'update_username':
        new_username = data.get('new_username')
        cursor = mysql.connection.cursor()
        cursor.execute('UPDATE customers SET user_id = %s WHERE user_id = %s', (new_username, user_id))
        mysql.connection.commit()
        cursor.close()
        session['user'] = new_username
        return jsonify({"message": "Username updated successfully!", "user": new_username}), 200

    elif action == 'update_email':
        new_email = data.get('new_email')
        if not new_email:
            return jsonify({"error": "New email required"}), 400

        cursor = mysql.connection.cursor()
        cursor.execute('UPDATE customers SET email = %s WHERE user_id = %s', (new_email, user_id))
        mysql.connection.commit()
        cursor.close()
        return jsonify({"message": "Email updated successfully!"}), 200

    elif action == 'update_password':
        current_password = data.get('current_password')
        new_password = data.get('new_password')
        confirm_password = data.get('confirm_password')

        cursor = mysql.connection.cursor()
        cursor.execute('SELECT password FROM customers WHERE user_id = %s', [user_id])
        result = cursor.fetchone()
        cursor.close()

        if not result or not check_password_hash(result[0], current_password):
            return jsonify({"error": "Current password is incorrect"}), 400

        if new_password != confirm_password:
            return jsonify({"error": "Passwords do not match"}), 400

        hashed_password = generate_password_hash(new_password)
        cursor = mysql.connection.cursor()
        cursor.execute('UPDATE customers SET password = %s WHERE user_id = %s', (hashed_password, user_id))
        mysql.connection.commit()
        cursor.close()
        return jsonify({"message": "Password updated successfully!"}), 200

    return jsonify({"error": "Invalid action"}), 400

@app.route('/api/order_history', methods=['GET'])
def order_history():
    customer_id = session.get('customer_id')  
    if not customer_id:
        return jsonify({"error": "Unauthorized. Please log in."}), 401
    
    orders = get_past_purchases(customer_id)
    return jsonify({"orders": orders}), 200

def get_past_purchases(customer_id):
    cursor = mysql.connection.cursor(DictCursor)

    # One row per ORDER (transaction), most recent first.
    cursor.execute('''
        SELECT transaction_id, confirmation_number, transaction_date,
               subtotal, shipping_cost, tax, grand_total
        FROM transactions
        WHERE customer_id = %s
        ORDER BY transaction_date DESC
    ''', (customer_id,))
    transactions = cursor.fetchall()

    orders = []
    for t in transactions:
        cursor.execute('''
            SELECT item_name, quantity, item_price
            FROM transaction_items
            WHERE transaction_id = %s
        ''', (t['transaction_id'],))
        items = cursor.fetchall()

        formatted_items = [
            {
                "name": item['item_name'],
                "quantity": item['quantity'],
                "price": float(item['item_price']),
                "subtotal": round(float(item['quantity'] * item['item_price']), 2)
            }
            for item in items
        ]
        items_subtotal = round(sum(item['subtotal'] for item in formatted_items), 2)

        orders.append({
            "confirmation_number": t['confirmation_number'],
            "transaction_date": str(t['transaction_date']) if t['transaction_date'] else None,
            "items": formatted_items,
            "summary": {
                # Older orders placed before these columns existed fall back
                # to just the item subtotal so they still render sensibly.
                "subtotal": float(t['subtotal']) if t['subtotal'] is not None else items_subtotal,
                "shipping_cost": float(t['shipping_cost']) if t['shipping_cost'] is not None else None,
                "tax": float(t['tax']) if t['tax'] is not None else None,
                "grand_total": float(t['grand_total']) if t['grand_total'] is not None else items_subtotal,
            }
        })

    cursor.close()
    return orders


@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    f_name = data.get("f_name")
    l_name = data.get("l_name")
    username = data.get("username")
    password = data.get("password")
    email = data.get("email")
    captcha_token = data.get("captcha_token")

    if not all([f_name, l_name, username, password, email]):
        return jsonify({"error": "All fields are required"}), 400

    if len(username) < 5:
        return jsonify({"error": "Username must be at least 5 characters long"}), 400
        
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long"}), 400

    if not verify_captcha(captcha_token):
        return jsonify({"error": "Captcha verification failed. Please try again."}), 400

    cursor = mysql.connection.cursor()
    cursor.execute('SELECT user_id FROM customers WHERE user_id = %s', [username])
    result = cursor.fetchone()

    if result:
        cursor.close()
        return jsonify({"error": "Username is already taken"}), 400

    hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
    customer_id = generate_customer_id()
    verification_token = secrets.token_urlsafe(32)

    cursor.execute('''INSERT INTO customers (customer_id, f_name, l_name, user_id, password, email, email_verified, verification_token)
                      VALUES (%s, %s, %s, %s, %s, %s, %s, %s)''',
                   (customer_id, f_name, l_name, username, hashed_password, email, 0, verification_token))
    mysql.connection.commit()
    cursor.close()

    send_verification_email(email, username, verification_token)

    # No session is created here anymore - the account exists, but the user
    # must verify their email (see /api/verify_email/<token>) before /api/login
    # will let them in.
    return jsonify({
        "message": "Registration successful! Check your email to verify your account before logging in.",
        "user": username,
        "customer_id": customer_id
    }), 201


@app.route('/api/verify_email/<token>', methods=['GET'])
def verify_email(token):
    cursor = mysql.connection.cursor()
    cursor.execute('SELECT customer_id FROM customers WHERE verification_token = %s', [token])
    result = cursor.fetchone()

    if not result:
        cursor.close()
        return jsonify({"error": "This verification link is invalid or has already been used."}), 400

    cursor.execute('UPDATE customers SET email_verified = 1, verification_token = NULL WHERE customer_id = %s', [result[0]])
    mysql.connection.commit()
    cursor.close()

    return jsonify({"message": "Email verified! You can now log in."}), 200


@app.route('/api/resend_verification', methods=['POST'])
def resend_verification():
    data = request.get_json() or {}
    username = data.get("username")

    if not username:
        return jsonify({"error": "Username is required"}), 400

    cursor = mysql.connection.cursor()
    cursor.execute('SELECT email, email_verified FROM customers WHERE user_id = %s', [username])
    result = cursor.fetchone()

    if not result:
        cursor.close()
        return jsonify({"error": "Account not found"}), 404

    if result[1]:
        cursor.close()
        return jsonify({"message": "This account is already verified - you can log in."}), 200

    new_token = secrets.token_urlsafe(32)
    cursor.execute('UPDATE customers SET verification_token = %s WHERE user_id = %s', [new_token, username])
    mysql.connection.commit()
    cursor.close()

    send_verification_email(result[0], username, new_token)

    return jsonify({"message": "Verification email resent - check your inbox."}), 200

@app.route('/api/store', methods=['GET'])
def store():
    # Inventory is public now: guests can browse the store, they just can't
    # add to cart (that's still gated by session checks in /api/cart/*).
    cursor = mysql.connection.cursor()
    cursor.execute('SELECT item_name, item_quantity, item_price, image_url FROM inventory')
    inventory = cursor.fetchall()
    cursor.close()

    inventory_list = [
        {
            "name": item[0],
            "quantity": int(item[1]),
            "price": float(item[2]),
            "image_url": item[3]
        }
        for item in inventory
    ]

    user_name = None
    cart = []
    if "user" in session:
        user_name = session["user"]
        cart = get_cart_from_db(session["customer_id"])

    return jsonify({
        "inventory": inventory_list,
        "user_name": user_name,
        "cart": cart
    }), 200

def get_cart_from_db(customer_id):
    cursor = mysql.connection.cursor()
    # GROUP BY collapses any duplicate (customer_id, item_name) rows into one
    # line, so even if bad data exists (or sneaks back in) the API never
    # hands the frontend more than one row per item.
    cursor.execute('''SELECT c.item_name, SUM(c.quantity) AS quantity, i.item_price, i.image_url
                      FROM cart c
                      JOIN inventory i ON c.item_name = i.item_name
                      WHERE c.customer_id = %s
                      GROUP BY c.item_name, i.item_price, i.image_url''', [customer_id])
    cart_items = cursor.fetchall()
    cursor.close()
    
    cart_list = [
        {
            "name": item[0],
            "quantity": int(item[1]),
            "price": float(item[2]),
            "subtotal": round(float(item[1] * item[2]), 2),
            "image_url": item[3]
        }
        for item in cart_items
    ]
    return cart_list


def update_cart_in_db(customer_id, item, new_quantity):
    cursor = mysql.connection.cursor()
    if new_quantity > 0:
        # Explicitly check for an existing row instead of relying solely on
        # ON DUPLICATE KEY UPDATE, which silently degrades into a plain
        # INSERT (creating a duplicate row) if the (customer_id, item_name)
        # unique key is ever missing from the table. This way the app can't
        # create duplicate cart rows even if the schema constraint is gone.
        cursor.execute('SELECT 1 FROM cart WHERE customer_id = %s AND item_name = %s',
                       (customer_id, item))
        exists = cursor.fetchone()
        if exists:
            cursor.execute('UPDATE cart SET quantity = %s WHERE customer_id = %s AND item_name = %s',
                           (new_quantity, customer_id, item))
        else:
            cursor.execute('INSERT INTO cart (customer_id, item_name, quantity) VALUES (%s, %s, %s)',
                           (customer_id, item, new_quantity))
    else:
        # Removes every row for this customer+item, so any duplicates left
        # over from before the fix get cleaned up the next time this item
        # is touched.
        cursor.execute('DELETE FROM cart WHERE customer_id = %s AND item_name = %s',
                       (customer_id, item))
    mysql.connection.commit()
    cursor.close()


@app.route('/api/cart', methods=['GET'])
def get_cart():
    customer_id = session.get('customer_id')
    if not customer_id:
        return jsonify({"error": "Unauthorized. Please log in."}), 401
    
    cart_items = get_cart_from_db(customer_id)

    total_price = round(sum(item['subtotal'] for item in cart_items), 2)
    
    return jsonify({
        "cart": cart_items,
        "total_price": total_price
    }), 200

@app.route('/api/cart/update', methods=['POST'])
def update_cart():
    customer_id = session.get('customer_id')
    if not customer_id:
        return jsonify({"error": "Unauthorized. Please log in."}), 401

    data = request.get_json() or {}
    item = data.get('item')
    action = data.get('action') 
    quantity = int(data.get('quantity', 1))

    if not item or not action:
        return jsonify({"error": "Item and action are required."}), 400


    current_cart = get_cart_from_db(customer_id)
    
    current_quantity = 0
    for cart_item in current_cart:
        if cart_item['name'] == item:
            current_quantity = cart_item['quantity']
            break

    if action == 'increase':
        new_quantity = current_quantity + quantity
    elif action == 'decrease':
        new_quantity = current_quantity - quantity
    else:
        return jsonify({"error": "Invalid action"}), 400

    update_cart_in_db(customer_id, item, max(0, new_quantity))

    updated_cart = get_cart_from_db(customer_id)
    new_total = round(sum(i['subtotal'] for i in updated_cart), 2)

    return jsonify({
        "message": f"Cart updated for {item}",
        "cart": updated_cart,
        "total_price": new_total
    }), 200


@app.route('/api/logout', methods=['POST'])
def logout():
    session.pop("user", None)
    session.pop("customer_id", None)
    return jsonify({"message": "Logged out successfully"}), 200



@app.route('/api/item_detail/<item>', methods=['GET'])
def get_item_detail(item):
    # Also public, to match /api/store - guests can open the detail popup too.
    cursor = mysql.connection.cursor()
    cursor.execute('SELECT item_name, item_quantity, item_price, image_url FROM inventory WHERE item_name = %s', [item])
    result = cursor.fetchone()
    cursor.close()

    if not result:
        return jsonify({"error": "Item not found"}), 404

    item_name, item_quantity, item_price, image_url = result
    return jsonify({
        "name": item_name,
        "quantity": int(item_quantity),
        "price": float(item_price),
        "image_url": image_url
    }), 200


@app.route('/api/cart/add', methods=['POST'])
def add_to_cart():
    if "user" not in session:
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json() or {}
    item_name = data.get('item_name')
    quantity = int(data.get('quantity', 1))

    if not item_name or quantity <= 0:
        return jsonify({"error": "Invalid item or quantity"}), 400

    customer_id = session.get('customer_id')

    cursor = mysql.connection.cursor()
    cursor.execute('SELECT item_quantity FROM inventory WHERE item_name = %s', [item_name])
    stock_result = cursor.fetchone()
    cursor.close()

    if not stock_result:
        return jsonify({"error": "Item not found in inventory"}), 404

    max_stock = int(stock_result[0])

    cart_items = get_cart_from_db(customer_id)
    current_quantity = 0
    for cart_item in cart_items:
        if cart_item['name'] == item_name:
            current_quantity = cart_item['quantity']
            break

    total_quantity = current_quantity + quantity
    if total_quantity > max_stock:
        return jsonify({
            "error": f"Cannot add more than {max_stock} items to your cart. You currently have {current_quantity} in your cart."
        }), 400

    update_cart_in_db(customer_id, item_name, total_quantity)

    return jsonify({
        "message": f"Added {quantity} x {item_name} to cart",
        "cart": get_cart_from_db(customer_id)
    }), 200


@app.route('/api/shipping_info', methods=['GET', 'POST'])
def shipping_info():
    if "user" not in session:
        return jsonify({"error": "Unauthorized"}), 401

    customer_id = session.get('customer_id')

    if request.method == 'GET':
        cursor = mysql.connection.cursor()
        cursor.execute('SELECT country, city, address, zip_code FROM shipping_info WHERE customer_id = %s', [customer_id])
        info = cursor.fetchone()
        cursor.close()

        if not info:
            return jsonify({"shipping_info": None}), 200

        return jsonify({
            "shipping_info": {
                "country": info[0],
                "city": info[1],
                "address": info[2],
                "zip_code": info[3]
            }
        }), 200

    if request.method == 'POST':
        data = request.get_json() or {}
        country = data.get('country')
        city = data.get('city')
        address = data.get('address')
        zip_code = data.get('zip_code')

        if not all([country, city, address, zip_code]):
            return jsonify({"error": "All shipping fields are required"}), 400

        cursor = mysql.connection.cursor()
        cursor.execute('''
            INSERT INTO shipping_info (customer_id, country, city, address, zip_code)
            VALUES (%s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE country=%s, city=%s, address=%s, zip_code=%s
        ''', (customer_id, country, city, address, zip_code, country, city, address, zip_code))
        mysql.connection.commit()
        cursor.close()

        return jsonify({"message": "Shipping information updated successfully"}), 200


@app.route('/api/checkout', methods=['GET', 'POST'])
def checkout():
    if "user" not in session:
        return jsonify({"error": "Unauthorized"}), 401

    customer_id = session.get('customer_id')
    cart_items = get_cart_from_db(customer_id)

    if not cart_items:
        return jsonify({"error": "Cart is empty"}), 400

    cursor = mysql.connection.cursor()
    cursor.execute('SELECT country, city, address, zip_code FROM shipping_info WHERE customer_id = %s', [customer_id])
    shipping_row = cursor.fetchone()
    cursor.close()

    if not shipping_row:
        return jsonify({"error": "Shipping information missing", "redirect": "/shipping"}), 400

    total_price = Decimal(str(sum(item['subtotal'] for item in cart_items)))
    shipping_cost = Decimal('10.00') if total_price < Decimal('50.00') else Decimal('0.00')
    tax = (total_price * Decimal('0.10')).quantize(Decimal('0.01'))
    grand_total = (total_price + shipping_cost + tax).quantize(Decimal('0.01'))

    if request.method == 'GET':
        return jsonify({
            "cart": cart_items,
            "shipping_info": {
                "country": shipping_row[0],
                "city": shipping_row[1],
                "address": shipping_row[2],
                "zip_code": shipping_row[3]
            },
            "summary": {
                "subtotal": float(total_price),
                "shipping_cost": float(shipping_cost),
                "tax": float(tax),
                "grand_total": float(grand_total)
            }
        }), 200

    if request.method == 'POST':
        data = request.get_json() or {}
        card_number = str(data.get('card_number', '')).replace(' ', '')
        expiration_date = data.get('expiration_date')
        cvv = data.get('cvv')

        if not validate_credit_card(card_number) or not validate_payment_info(card_number, expiration_date, cvv):
            return jsonify({"error": "Payment validation failed. Check details and try again."}), 422

        last_four_digits = card_number[-4:]
        confirmation_number = generate_confirmation_number()

        store_payment_info(card_number, expiration_date, cvv, confirmation_number, customer_id, cart_items,
                            subtotal=total_price, shipping_cost=shipping_cost, tax=tax, grand_total=grand_total,
                            shipping_row=shipping_row)
        send_confirmation_email(session["user"], confirmation_number, cart_items, last_four_digits, shipping_cost, tax)

        update_inventory_after_purchase(cart_items)
        clear_cart_from_db(customer_id)

        return jsonify({
            "message": "Order placed successfully",
            "confirmation_number": confirmation_number,
            "grand_total": float(grand_total)
        }), 200


def get_transactions_for_user(customer_id):
    cursor = mysql.connection.cursor(DictCursor) 
    cursor.execute("SELECT transaction_id, confirmation_number, transaction_date FROM transactions WHERE customer_id = %s", (customer_id,))
    transactions = cursor.fetchall() 
    cursor.close()
    return transactions


def get_items_for_transaction(transaction_id):
    cursor = mysql.connection.cursor() 
    query = "SELECT item_name, quantity, item_price FROM transaction_items WHERE transaction_id = %s"
    cursor.execute(query, (transaction_id,))
    items = cursor.fetchall()  
    cursor.close() 
    return items  


def generate_confirmation_number():
    return str(random.randint(1000000000, 9999999999))


def store_payment_info(card_number, expiration_date, cvv, confirmation_number, customer_id, cart_items,
                        subtotal, shipping_cost, tax, grand_total, shipping_row):
    conn = mysql.connection
    cursor = conn.cursor()

    # Snapshot the totals AND the shipping address used for this specific
    # order. Recomputing these later (e.g. for order history) is not
    # reliable - the cart is emptied right after checkout, and shipping
    # rates or the customer's saved address can change over time. Storing
    # them once, here, at the moment of purchase, is the only way "past
    # orders" stays accurate forever.
    cursor.execute('''INSERT INTO transactions
                      (card_number, expiration_date, cvv, confirmation_number, customer_id, status,
                       subtotal, shipping_cost, tax, grand_total,
                       ship_country, ship_city, ship_address, ship_zip_code)
                      VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)''',
                   (card_number, expiration_date, cvv, confirmation_number, customer_id, "completed",
                    float(subtotal), float(shipping_cost), float(tax), float(grand_total),
                    shipping_row[0], shipping_row[1], shipping_row[2], shipping_row[3]))
    conn.commit()

    transaction_id = cursor.lastrowid

    for item in cart_items:
        cursor.execute('''INSERT INTO transaction_items (transaction_id, item_name, quantity, item_price, confirmation_number)
                          VALUES (%s, %s, %s, %s, %s)''',
                       (transaction_id, item['name'], item['quantity'], item['price'], confirmation_number))
    conn.commit()
    cursor.close()

def send_confirmation_email(user_id, confirmation_number, cart_items, last_four_digits, shipping_cost, tax):
    # Everything in here is wrapped in one try/except on purpose: a
    # confirmation email is a nice-to-have, not something that should be
    # able to take down checkout. By the time this runs, the order is
    # already saved (store_payment_info already committed), so a missing
    # template file, stale SMTP credentials, or a network hiccup here must
    # never surface as a failed checkout to the user.
    try:
        cursor = mysql.connection.cursor()
        cursor.execute('SELECT email FROM customers WHERE user_id = %s', [user_id])
        result = cursor.fetchone()
        cursor.close()

        if not result:
            print("User email not found.")
            return

        user_email = result[0]

        items_total = sum(item['subtotal'] for item in cart_items)
        grand_total = round(float(items_total) + float(shipping_cost) + float(tax), 2)

        with app.open_resource('templates/email_template.html') as f:
            template = f.read().decode('utf-8')

        msg = Message(f"Order Confirmation #{confirmation_number}",
                      recipients=[user_email])

        msg.html = render_template_string(template,
                                          user_id=user_id,
                                          cart=cart_items,
                                          grand_total=grand_total,
                                          last_four_digits=last_four_digits,
                                          confirmation_number=confirmation_number,
                                          shipping_cost=float(shipping_cost),
                                          tax=float(tax))

        mail.send(msg)
    except Exception as e:
        print(f"Failed to send confirmation email: {e}")


def update_inventory_after_purchase(cart_items):
    cursor = mysql.connection.cursor()
    for item in cart_items:
        cursor.execute('UPDATE inventory SET item_quantity = item_quantity - %s WHERE item_name = %s',
                       (item['quantity'], item['name']))
    mysql.connection.commit()
    cursor.close()



def validate_payment_info(card_number, expiration_date, cvv):
    if len(card_number) != 16 or not card_number.isdigit():
        return False
    if len(expiration_date.split('/')) != 2:
        return False
    mm, yy = expiration_date.split('/')
    if not (mm.isdigit() and yy.isdigit()) or not (1 <= int(mm) <= 12):
        return False
    if len(cvv) not in [3, 4] or not cvv.isdigit():
        return False
    return True


def luhn_check(card_number):
    def digits_of(n):
        return [int(d) for d in str(n)]
    def checksum(card_number):
        digits = digits_of(card_number)
        odd_digits = digits[-1::-2]
        even_digits = digits[-2::-2]
        return sum(odd_digits) + sum(sum(digits_of(d * 2)) for d in even_digits)
    return checksum(card_number) % 10 == 0


def validate_credit_card(card_number):
    card_number = card_number.replace(' ', '')
    card_length = len(card_number)
    if card_length < 13 or card_length > 19:
        return False
    if not card_number.isdigit():
        return False
    if not luhn_check(card_number):
        return False
    return True


def clear_cart_from_db(customer_id):
    cursor = mysql.connection.cursor()
    cursor.execute('DELETE FROM cart WHERE customer_id = %s', [customer_id])
    mysql.connection.commit()
    cursor.close()


@app.route('/api/success/<confirmation_number>', methods=['GET'])
def success(confirmation_number):
    if "user" not in session:
        return jsonify({"error": "Unauthorized"}), 401

    customer_id = session.get('customer_id')

    cursor = mysql.connection.cursor(DictCursor)
    cursor.execute('''SELECT transaction_id, confirmation_number, transaction_date, status,
                              subtotal, shipping_cost, tax, grand_total,
                              ship_country, ship_city, ship_address, ship_zip_code
                      FROM transactions 
                      WHERE confirmation_number = %s AND customer_id = %s''', 
                   (confirmation_number, customer_id))
    transaction = cursor.fetchone()
    
    if not transaction:
        cursor.close()
        return jsonify({"error": "Order not found"}), 404

    cursor.execute('''SELECT item_name, quantity, item_price 
                      FROM transaction_items 
                      WHERE transaction_id = %s''', [transaction['transaction_id']])
    items = cursor.fetchall()
    cursor.close()

    formatted_items = [
        {
            "name": item['item_name'],
            "quantity": item['quantity'],
            "price": float(item['item_price']),
            "subtotal": round(float(item['quantity'] * item['item_price']), 2)
        }
        for item in items
    ]

    # Orders placed before the subtotal/shipping/tax columns existed will
    # have NULLs here - fall back to recomputing just the item subtotal so
    # old orders still render instead of showing "$NaN".
    items_subtotal = round(sum(item['subtotal'] for item in formatted_items), 2)

    return jsonify({
        "message": "Order details retrieved",
        "confirmation_number": confirmation_number,
        "transaction_date": str(transaction['transaction_date']),
        "items": formatted_items,
        "summary": {
            "subtotal": float(transaction['subtotal']) if transaction['subtotal'] is not None else items_subtotal,
            "shipping_cost": float(transaction['shipping_cost']) if transaction['shipping_cost'] is not None else None,
            "tax": float(transaction['tax']) if transaction['tax'] is not None else None,
            "grand_total": float(transaction['grand_total']) if transaction['grand_total'] is not None else items_subtotal,
        },
        "shipping_info": {
            "country": transaction['ship_country'],
            "city": transaction['ship_city'],
            "address": transaction['ship_address'],
            "zip_code": transaction['ship_zip_code'],
        }
    }), 200


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)