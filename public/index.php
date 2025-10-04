<?php
// index.php (Front Controller)

// ----------------------------------------------------
// 1. Basic setup
// ----------------------------------------------------
declare(strict_types=1);

ini_set('session.save_path', 'sessions');
session_start();
if ( ! isset($_SESSION['gallery'])) {
    $_SESSION['gallery'] = readGallery('/gallery');
}
if ( ! isset($_SESSION['galleryIdx'])) {
    $_SESSION['galleryIdx'] = 0;
}


error_reporting(E_ALL);
ini_set('display_errors', '1');


require __DIR__ . '/../vendor/autoload.php';


// Parse the request URI (ignoring query string)
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
switch ($path) {
    case '/':
        homeHandler();
        break;

    case '/pic':
        $_SESSION['gallery'] = readGallery('gallery');
        picHandler();
        $_SESSION['galleryIdx']++;
        $_SESSION['galleryIdx'] %= count($_SESSION['gallery']);
        break;

    default:
        notFoundHandler();
        break;
}


// ----------------------------------------------------
// 4. Handlers
// ----------------------------------------------------
function homeHandler()
{
    $file = 'src/resources/templates/index.html';
    if (file_exists($file)) {
        // Return static HTML file
        header('Content-Type: text/html; charset=utf-8');
        readfile($file);
    } else {
        http_response_code(500);
        echo "<h1>500 Internal Server Error</h1><p>index.html not found.</p>";
    }
}


function readGallery(string $path)
{
    $dir   = dirname(__DIR__) . '/' . $path;
    $files = [];

    if ($handle = opendir($dir)) {
        while (false !== ($entry = readdir($handle))) {
            if ($entry !== "." && $entry !== "..") {
                $path    = $dir . DIRECTORY_SEPARATOR . $entry;
                $files[] = [
                    "name"     => basename($entry),
                    "type"     => is_dir($path) ? "directory" : "file",
                    "size"     => is_file($path) ? filesize($path) : null,
                    "modified" => date("Y-m-d H:i:s", filemtime($path))
                ];
            }
        }
        closedir($handle);
    }

    usort($files, function ($a, $b) {
        return $b['modified'] <=> $a['modified'];
    });

    return $files;
}


function picHandler()
{
    $file = $_SESSION['gallery'][$_SESSION['galleryIdx']];

    $path = dirname(__DIR__) . "/gallery/" . $file['name'];
    $mime = mime_content_type($path);
    header("Content-Type: $mime");
    header('Content-Length: ' . filesize($path));
    readfile($path);
}


function notFoundHandler()
{
    http_response_code(404);
    echo "<h1>404 Not Found</h1>";
}
