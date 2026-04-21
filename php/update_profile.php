<?php
// php/update_profile.php
session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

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

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Non connecté']);
    exit();
}

$userId = $_SESSION['user_id'];
$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data) {
    echo json_encode(['success' => false, 'message' => 'Données invalides']);
    exit();
}

try {
    $pdo = getDBConnection();
    
    if (!$pdo) {
        echo json_encode(['success' => false, 'message' => 'Erreur de connexion à la base de données']);
        exit();
    }
    
    // Mettre à jour les informations de base
    $updates = [];
    $params = [];
    
    if (isset($data['name'])) {
        $updates[] = "name = ?";
        $params[] = $data['name'];
    }
    if (isset($data['phone'])) {
        $updates[] = "phone = ?";
        $params[] = $data['phone'];
    }
    if (isset($data['location'])) {
        $updates[] = "location = ?";
        $params[] = $data['location'];
    }
    
    if (!empty($updates)) {
        $params[] = $userId;
        $sql = "UPDATE users SET " . implode(", ", $updates) . " WHERE id = ?";
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
    }
    
    // Gérer les paramètres du profil
    $stmt = $pdo->prepare("SELECT id FROM profile_settings WHERE user_id = ?");
    $stmt->execute([$userId]);
    $exists = $stmt->fetch();
    
    if ($exists) {
        $stmt = $pdo->prepare("
            UPDATE profile_settings 
            SET bio = ?, facebook = ?, twitter = ?, whatsapp = ?, updated_at = NOW()
            WHERE user_id = ?
        ");
        $stmt->execute([
            $data['bio'] ?? null,
            $data['facebook'] ?? null,
            $data['twitter'] ?? null,
            $data['whatsapp'] ?? null,
            $userId
        ]);
    } else {
        $stmt = $pdo->prepare("
            INSERT INTO profile_settings (user_id, bio, facebook, twitter, whatsapp, updated_at)
            VALUES (?, ?, ?, ?, ?, NOW())
        ");
        $stmt->execute([
            $userId,
            $data['bio'] ?? null,
            $data['facebook'] ?? null,
            $data['twitter'] ?? null,
            $data['whatsapp'] ?? null
        ]);
    }
    
    echo json_encode([
        'success' => true,
        'message' => 'Profil mis à jour avec succès'
    ]);
    
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Erreur: ' . $e->getMessage()]);
}
?>