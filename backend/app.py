from flask import Flask, redirect, url_for, render_template, request, session, flash, render_template_string
from flask_mysqldb import MySQL
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import random
from flask_mail import Mail, Message
from decimal import Decimal
from MySQLdb.cursors import DictCursor
import os


app = Flask(__name__)
app.secret_key = "hello"


app.config['MYSQL_HOST'] = os.environ.get('DB_HOST', 'localhost')
app.config['MYSQL_USER'] = os.environ.get('DB_USER', 'root')
app.config['MYSQL_PASSWORD'] = os.environ.get('DB_PASSWORD', '')
app.config['MYSQL_DB'] = os.environ.get('DB_NAME', 'mystoredb')


mysql = MySQL(app)



app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = 'bde1398@gmail.com'  
app.config['MAIL_PASSWORD'] = 'qvzz tzqt tfgm jnov'  
app.config['MAIL_DEFAULT_SENDER'] = 'bde1398@gmail.com'

mail = Mail(app)

def generate_customer_id():
    return str(random.randint(100000, 999999))

@app.route('/', methods=["POST", "GET"])
@app.route('/home', methods=["POST", "GET"])
def home():
    if 'customer_id' in session: 
        return redirect(url_for('store'))
    return render_template('home.html') 

@app.route('/login', methods=["POST", "GET"])
def login():
    if request.method == "POST":
        username = request.form["username"]
        password = request.form["password"]
        cursor = mysql.connection.cursor()
        cursor.execute('SELECT password, customer_id FROM customers WHERE user_id = %s', [username])
        result = cursor.fetchone()
        cursor.close()
        if result and check_password_hash(result[0], password):
            session["user"] = username
            session["customer_id"] = result[1]
            return redirect(url_for("store"))
        else:
            return render_template('login.html', error="Invalid username or password")
    return render_template('login.html')

@app.route('/profile', methods=['GET'])
def profile():
    if 'user' not in session:
        return redirect(url_for('login'))
    
    return render_template('profile.html')

@app.route('/edit_profile', methods=['GET', 'POST'])
def edit_profile():
    if 'user' not in session:
        return redirect(url_for('login'))

    if request.method == 'POST':
        action = request.form.get('action')
        user_id = session['user']

        if action == 'update_username':
            new_username = request.form['new_username']
            cursor = mysql.connection.cursor()
            cursor.execute('UPDATE customers SET user_id = %s WHERE user_id = %s', (new_username, user_id))
            mysql.connection.commit()
            cursor.close()
            flash('Username updated successfully!')
            return redirect(url_for('edit_profile'))

        elif action == 'update_email':
            new_email = request.form['new_email']
            cursor = mysql.connection.cursor()
            cursor.execute('UPDATE customers SET email = %s WHERE user_id = %s', (new_email, user_id))
            mysql.connection.commit()
            cursor.close()
            flash('Email updated successfully!')
            return redirect(url_for('edit_profile'))

        elif action == 'update_password':
            current_password = request.form['current_password']
            new_password = request.form['new_password']
            confirm_password = request.form['confirm_password']

            cursor = mysql.connection.cursor()
            cursor.execute('SELECT password FROM customers WHERE user_id = %s', [user_id])
            result = cursor.fetchone()
            cursor.close()

            if not result or not check_password_hash(result[0], current_password):
                flash('Current password is incorrect', 'error_password')
                return redirect(url_for('edit_profile'))

            if new_password != confirm_password:
                flash('Passwords do not match', 'error_password')
                return redirect(url_for('edit_profile'))

            hashed_password = generate_password_hash(new_password)
            cursor = mysql.connection.cursor()
            cursor.execute('UPDATE customers SET password = %s WHERE user_id = %s', (hashed_password, user_id))
            mysql.connection.commit()
            cursor.close()
            flash('Password updated successfully!')
            return redirect(url_for('edit_profile'))

    cursor = mysql.connection.cursor()
    cursor.execute('SELECT f_name, l_name, email FROM customers WHERE user_id = %s', [session['user']])
    user = cursor.fetchone()
    cursor.close()

    return render_template('edit_profile.html', user=user)

@app.route('/order_history')
def order_history():
    customer_id = session.get('customer_id')  
    if customer_id:  
        purchases = get_past_purchases(customer_id) 
        if purchases:  
            return render_template('order_history.html', purchases=purchases)
        else:
            flash("You have no past purchases.", "info")
            return render_template('order_history.html', purchases=[])
    else:
        flash("You need to log in first!", "warning")
        return redirect(url_for('home'))

def get_past_purchases(customer_id):
    cursor = mysql.connection.cursor(DictCursor)
    
    query = """
    SELECT t.transaction_id, t.transaction_date, ti.item_name, ti.quantity, ti.item_price
    FROM transaction_items ti
    JOIN transactions t ON ti.transaction_id = t.transaction_id
    WHERE t.customer_id = %s
    ORDER BY t.transaction_date DESC
    """
    
    cursor.execute(query, (customer_id,))
    purchases = cursor.fetchall()
    print("Fetched purchases:", purchases)
    
    cursor.close()
    
    return purchases


@app.route('/register', methods=["POST", "GET"])
def register():
    if request.method == "POST":
        f_name = request.form["f_name"]
        l_name = request.form["l_name"]
        username = request.form["username"]
        password = request.form["password"]
        email = request.form["email"]

        if len(username) < 5:
            return render_template('register.html', error="Username must be at least 5 characters long")
        if len(password) < 6:
            return render_template('register.html', error="Password must be at least 6 characters long")

        cursor = mysql.connection.cursor()
        cursor.execute('SELECT user_id FROM customers WHERE user_id = %s', [username])
        result = cursor.fetchone()

        if result:
            cursor.close()
            return render_template('register.html', error="Username is already taken")

        hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
        customer_id = generate_customer_id()
        cursor.execute('''INSERT INTO customers (customer_id, f_name, l_name, user_id, password, email)
                          VALUES (%s, %s, %s, %s, %s, %s)''',
                       (customer_id, f_name, l_name, username, hashed_password, email))
        mysql.connection.commit()
        cursor.close()

        session["user"] = username
        session["customer_id"] = customer_id
        return redirect(url_for("store"))
    return render_template('register.html')

@app.route('/store')
def store():
    if "user" not in session:
        return redirect(url_for("login"))
    cursor = mysql.connection.cursor()
    cursor.execute('SELECT item_name, item_quantity, item_price FROM inventory')
    inventory = cursor.fetchall()
    cursor.close()
    inventory_dict = {item[0]: {'quantity': item[1], 'price': item[2]} for item in inventory}
    cart = get_cart_from_db(session["customer_id"])
    return render_template('store.html', inventory=inventory_dict, user_name=session["user"], cart=cart)

def get_cart_from_db(customer_id):
    cursor = mysql.connection.cursor()
    cursor.execute('''SELECT c.item_name, c.quantity, i.item_price
                      FROM cart c
                      JOIN inventory i ON c.item_name = i.item_name
                      WHERE c.customer_id = %s''', [customer_id])
    cart_items = cursor.fetchall()
    cursor.close()
    return {item[0]: {'quantity': item[1], 'price': item[2]} for item in cart_items}

def update_cart_in_db(customer_id, item, new_quantity):
    cursor = mysql.connection.cursor()
    if new_quantity > 0:
        cursor.execute('''INSERT INTO cart (customer_id, item_name, quantity) 
                          VALUES (%s, %s, %s) 
                          ON DUPLICATE KEY UPDATE quantity = %s''',
                       (customer_id, item, new_quantity, new_quantity))
    else:
        cursor.execute('DELETE FROM cart WHERE customer_id = %s AND item_name = %s',
                       (customer_id, item))
    mysql.connection.commit()
    cursor.close()

@app.route('/update_cart/<item>', methods=['POST'])
def update_cart(item):
    action = request.form.get('action')
    quantity = int(request.form.get('quantity', 1))
    customer_id = session.get('customer_id')
    if not customer_id:
        return redirect(url_for('login'))
    if action == 'increase':
        cart = get_cart_from_db(customer_id)
        current_quantity = cart.get(item, {'quantity': 0})['quantity']
        update_cart_in_db(customer_id, item, current_quantity + quantity)
    elif action == 'decrease':
        cart = get_cart_from_db(customer_id)
        current_quantity = cart.get(item, {'quantity': 0})['quantity']
        new_quantity = current_quantity - quantity
        if new_quantity > 0:
            update_cart_in_db(customer_id, item, new_quantity)
        else:
            update_cart_in_db(customer_id, item, 0)
    return redirect(url_for('cart'))


@app.route('/cart', methods=['GET'])
def cart():
    if "user" not in session:
        return redirect(url_for('login'))
    
    cart = get_cart_from_db(session.get('customer_id'))
    total_price = Decimal(sum(details['quantity'] * details['price'] for details in cart.values()))
    
    return render_template('cart.html', cart=cart, total_price=total_price)


@app.route('/logout', methods=["GET", "POST"])
def logout():
    session.pop("user", None)
    session.pop("customer_id", None)
    return redirect(url_for("login"))

@app.route('/item_detail/<item>', methods=['GET', 'POST'])
def item_detail(item):
    if "user" not in session:
        return redirect(url_for("login"))

    cursor = mysql.connection.cursor()
    cursor.execute('SELECT item_name, item_quantity, item_price FROM inventory WHERE item_name = %s', [item])
    result = cursor.fetchone()
    cursor.close()

    if result:
        item_name, item_quantity, item_price = result
        item_quantity = int(item_quantity)
        item_price = float(item_price)

        if request.method == 'POST' and item_quantity > 0:
            action = request.form.get('action')
            quantity = int(request.form.get('quantity', 1))
            if action == 'add':
                cart = get_cart_from_db(session["customer_id"])
                current_quantity = cart.get(item_name, {'quantity': 0})['quantity']
                total_quantity = current_quantity + quantity
                if total_quantity > item_quantity:
                    error_msg = f"Cannot add more than {item_quantity} items to your cart. You currently have {current_quantity} in your cart."
                    return render_template('item_detail.html', item=item_name, quantity=item_quantity, price=item_price, error=error_msg)
                update_cart_in_db(session["customer_id"], item_name, total_quantity)
            return redirect(url_for('store'))

        return render_template('item_detail.html', item=item_name, quantity=item_quantity, price=item_price)

    return "Item not found", 404

@app.route('/shipping_info', methods=['GET', 'POST'])
def shipping_info():
    if "user" not in session:
        return redirect(url_for('login'))

    if request.method == 'POST':
        customer_id = session.get('customer_id')
        country = request.form['country']
        city = request.form['city']
        address = request.form['address']
        zip_code = request.form['zip_code']

        cursor = mysql.connection.cursor()
        cursor.execute('''
            INSERT INTO shipping_info (customer_id, country, city, address, zip_code)
            VALUES (%s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE country=%s, city=%s, address=%s, zip_code=%s
        ''', (customer_id, country, city, address, zip_code, country, city, address, zip_code))
        mysql.connection.commit()
        cursor.close()

        return redirect(url_for('checkout'))

    return render_template('shipping_info.html')


@app.route('/checkout', methods=['GET', 'POST'])
def checkout():
    if "user" not in session:
        return redirect(url_for('login'))

    customer_id = session.get('customer_id')
    cart = get_cart_from_db(customer_id)

    cursor = mysql.connection.cursor()
    cursor.execute('SELECT country, city, address, zip_code FROM shipping_info WHERE customer_id = %s', [customer_id])
    shipping_info = cursor.fetchone()
    cursor.close()

    if not shipping_info:
        return redirect(url_for('shipping_info'))

    total_price = Decimal(sum(details['quantity'] * details['price'] for details in cart.values()))
    shipping_cost = Decimal('10.00') if total_price < Decimal('50.00') else Decimal('0.00')
    tax = total_price * Decimal('0.10')
    grand_total = (total_price + shipping_cost + tax).quantize(Decimal('0.01'))  

    if request.method == 'POST':
        card_number = request.form['card_number'].replace(' ', '')
        expiration_date = request.form['expiration_date']
        cvv = request.form['cvv']

        if validate_credit_card(card_number) and validate_payment_info(card_number, expiration_date, cvv):
            last_four_digits = card_number[-4:]
            confirmation_number = generate_confirmation_number()

            store_payment_info(card_number, expiration_date, cvv, confirmation_number, customer_id, cart)

            send_confirmation_email(session["user"], confirmation_number, cart, last_four_digits, shipping_cost, tax)

            update_inventory_after_purchase(cart)
            clear_cart_from_db(customer_id)

            return redirect(url_for('success'))
        else:
            flash('Payment validation failed. Please check your details and try again.')
            return redirect(url_for('checkout'))

    return render_template('checkout.html', total_price=total_price, shipping_cost=shipping_cost, tax=tax, grand_total=grand_total, shipping_info=shipping_info)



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

def store_payment_info(card_number, expiration_date, cvv, confirmation_number, customer_id, cart):
    conn = mysql.connection
    cursor = conn.cursor()
    
    cursor.execute('''INSERT INTO transactions (card_number, expiration_date, cvv, confirmation_number, customer_id, status)
                      VALUES (%s, %s, %s, %s, %s, %s)''',
                   (card_number, expiration_date, cvv, confirmation_number, customer_id, "completed"))
    conn.commit()
    
    transaction_id = cursor.lastrowid
    
    for item, details in cart.items():
        cursor.execute('''INSERT INTO transaction_items (transaction_id, item_name, quantity, item_price, confirmation_number)
                          VALUES (%s, %s, %s, %s, %s)''',
                       (transaction_id, item, details['quantity'], details['price'], confirmation_number))
    conn.commit()
    cursor.close()

def send_confirmation_email(user_id, confirmation_number, cart, last_four_digits, shipping_cost, tax):
    cursor = mysql.connection.cursor()
    cursor.execute('SELECT email FROM customers WHERE user_id = %s', [user_id])
    result = cursor.fetchone()
    cursor.close()

    if not result:
        print("User email not found.")
        return

    user_email = result[0]

    grand_total = sum(details['quantity'] * details['price'] for details in cart.values())

    with app.open_resource('templates/email_template.html') as f:
        template = f.read().decode('utf-8')

    msg = Message(f"Order Confirmation #{confirmation_number}",
                  recipients=[user_email])
    msg.html = render_template_string(template, user_id=user_id, cart=cart, grand_total=grand_total,
                                      last_four_digits=last_four_digits, confirmation_number=confirmation_number,
                                      shipping_cost=shipping_cost, tax=tax)

    try:
        mail.send(msg)
    except Exception as e:
        print(f"Failed to send email: {e}")


def update_inventory_after_purchase(cart):
    cursor = mysql.connection.cursor()
    for item_name, details in cart.items():
        cursor.execute('UPDATE inventory SET item_quantity = item_quantity - %s WHERE item_name = %s',
                       (details['quantity'], item_name))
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

@app.route('/success')
def success():
    return render_template('success.html')




if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
