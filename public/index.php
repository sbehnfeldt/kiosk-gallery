<?php
// index.php (Front Controller)

// ----------------------------------------------------
// 1. Basic setup
// ----------------------------------------------------
declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '1');

// Autoload classes (if using Composer)
require __DIR__ . '/../vendor/autoload.php';

// ----------------------------------------------------
// 2. Routing
// ----------------------------------------------------

// Parse the request URI (ignoring query string)
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// A very simple router map
$routes = [
    '/'        => 'homeHandler',
    '/about'   => 'aboutHandler',
    '/gallery' => 'galleryHandler',
];

// ----------------------------------------------------
// 3. Dispatching
// ----------------------------------------------------
if (isset($routes[$path])) {
    $handler = $routes[$path];
    $handler();
} else {
    notFoundHandler();
}

// ----------------------------------------------------
// 4. Handlers
// ----------------------------------------------------
function homeHandler() {
    $file = __DIR__ . '/resources/index.html';
    if (file_exists($file)) {
        // Return static HTML file
        header('Content-Type: text/html; charset=utf-8');
        readfile($file);
    } else {
        http_response_code(500);
        echo "<h1>500 Internal Server Error</h1><p>index.html not found.</p>";
    }
}


function aboutHandler()
{
    echo "<h1>About</h1><p>About this site…</p>";
}

function galleryHandler()
{
    echo "<h1>Gallery</h1><p>Here is a rotating gallery of images.</p>";
}

function notFoundHandler()
{
    http_response_code(404);
    echo "<h1>404 Not Found</h1>";
}
