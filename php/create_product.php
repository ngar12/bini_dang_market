<?php
// php/create_product.php - Version définitive avec seller_id
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'bini_dang_market');
define('DB_USER', 'root');
define('DB_PASS', '');

function getDBConnection() {
    try {
        $pdo = new PDO(
            "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
            ]
        );
        return $pdo;
    } catch(PDOException $e) {
        return null;
    }
}

// Vérifier connexion
if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Vous devez être connecté']);
    exit();
}

// Lire les données
$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data) {
    echo json_encode(['success' => false, 'message' => 'Données invalides']);
    exit();
}

// Récupérer les données
$title = trim($data['title'] ?? '');
$description = trim($data['description'] ?? '');
$price = floatval($data['price'] ?? 0);
$type = trim($data['type'] ?? 'vente');
$category = trim($data['category'] ?? 'autres');
$location = trim($data['location'] ?? '');

// Validations
if (empty($title)) {
    echo json_encode(['success' => false, 'message' => 'Le titre est obligatoire']);
    exit();
}

if (empty($description)) {
    echo json_encode(['success' => false, 'message' => 'La description est obligatoire']);
    exit();
}

if ($price <= 0) {
    echo json_encode(['success' => false, 'message' => 'Le prix doit être supérieur à 0']);
    exit();
}

try {
    $pdo = getDBConnection();
    
    if (!$pdo) {
        echo json_encode(['success' => false, 'message' => 'Erreur de connexion à la base de données']);
        exit();
    }
    
    $seller_id = $_SESSION['user_id'];
    
    // Requête avec seller_id
    $sql = "INSERT INTO products (seller_id, title, description, price, type, category, location, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'active', NOW())";
    
    $stmt = $pdo->prepare($sql);
    $result = $stmt->execute([$seller_id, $title, $description, $price, $type, $category, $location]);
    
    if ($result) {
        echo json_encode([
            'success' => true,
            'message' => 'Annonce publiée avec succès',
            'product_id' => $pdo->lastInsertId()
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Erreur lors de l\'insertion']);
    }
    
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Erreur SQL: ' . $e->getMessage()]);
}
?>