<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

try {
    $pdo = new PDO('mysql:host=localhost;dbname=bini_dang_market;charset=utf8', 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $stmt = $pdo->query("
        SELECT r.*, u1.name as from_name, u2.name as to_name 
        FROM reviews r
        JOIN users u1 ON r.from_id = u1.id
        JOIN users u2 ON r.to_id = u2.id
        ORDER BY r.created_at DESC
    ");
    $reviews = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['success' => true, 'reviews' => $reviews]);
    
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage(), 'reviews' => []]);
}
?>