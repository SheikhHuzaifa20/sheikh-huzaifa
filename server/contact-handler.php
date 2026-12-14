<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function sendWhatsAppTemplate(string $text): bool {
    // Optional: requires an approved Meta WhatsApp Cloud API template with one {{1}} body variable.
    $token = getenv('WHATSAPP_CLOUD_TOKEN') ?: '';
    $phoneId = getenv('WHATSAPP_PHONE_NUMBER_ID') ?: '';
    $template = getenv('WHATSAPP_TEMPLATE_NAME') ?: '';
    if ($token === '' || $phoneId === '' || $template === '' || !function_exists('curl_init')) return false;

    $version = getenv('WHATSAPP_GRAPH_API_VERSION') ?: 'v21.0';
    $payload = [
        'messaging_product' => 'whatsapp',
        'to' => '923422132629',
        'type' => 'template',
        'template' => [
            'name' => $template,
            'language' => ['code' => getenv('WHATSAPP_TEMPLATE_LANGUAGE') ?: 'en'],
            'components' => [[
                'type' => 'body',
                'parameters' => [['type' => 'text', 'text' => mb_substr($text, 0, 900)]],
            ]],
        ],
    ];
    $ch = curl_init("https://graph.facebook.com/{$version}/{$phoneId}/messages");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 12,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $token, 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
    ]);
    $response = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    if ($response === false) error_log('Portfolio WhatsApp notification failed: ' . curl_error($ch));
    curl_close($ch);
    if ($status < 200 || $status >= 300) error_log('Portfolio WhatsApp notification returned HTTP ' . $status);
    return $response !== false && $status >= 200 && $status < 300;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, ['success' => false, 'message' => 'Method not allowed.']);
}

session_start();
$now = time();
$_SESSION['sh_contact_times'] = array_values(array_filter(
    $_SESSION['sh_contact_times'] ?? [],
    static fn ($time) => is_int($time) && $now - $time < 60
));
if (count($_SESSION['sh_contact_times']) >= 3) {
    respond(429, ['success' => false, 'message' => 'Please wait a minute before sending another message.']);
}

$input = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($input)) respond(400, ['success' => false, 'message' => 'Invalid request.']);
if (trim((string)($input['company_website'] ?? '')) !== '') respond(200, ['success' => true]);

$name = trim((string)($input['name'] ?? ''));
$email = trim((string)($input['email'] ?? ''));
$phone = trim((string)($input['phone'] ?? ''));
$package = trim((string)($input['package'] ?? ''));
$message = trim((string)($input['message'] ?? ''));
$allowedPackages = ['Basic', 'Standard', 'Premium', 'Custom'];
if (mb_strlen($name) < 2 || mb_strlen($name) > 100) respond(422, ['success' => false, 'message' => 'Enter a name between 2 and 100 characters.']);
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 254) respond(422, ['success' => false, 'message' => 'Enter a valid email address.']);
if (mb_strlen($phone) > 40) respond(422, ['success' => false, 'message' => 'Phone number is too long.']);
if (!in_array($package, $allowedPackages, true)) respond(422, ['success' => false, 'message' => 'Choose a valid package.']);
if (mb_strlen($message) < 10 || mb_strlen($message) > 1200) respond(422, ['success' => false, 'message' => 'Project details must be between 10 and 1200 characters.']);

$_SESSION['sh_contact_times'][] = $now;
$recipient = 'lfsm.sheikhhuzaifa122@gmail.com';
$sender = $recipient;
// On Windows, pass an explicit envelope sender to the configured sendmail program.
ini_set('sendmail_from', $sender);
$sendmailCommand = trim((string)ini_get('sendmail_path'), " \t\n\r\0\x0B\"'");
$sendmailConfigPath = $sendmailCommand !== '' ? dirname($sendmailCommand) . DIRECTORY_SEPARATOR . 'sendmail.ini' : '';
if (PHP_OS_FAMILY === 'Windows' && is_file($sendmailConfigPath)) {
    $sendmailConfig = @parse_ini_file($sendmailConfigPath, false, INI_SCANNER_RAW) ?: [];
    if (stripos((string)($sendmailConfig['smtp_server'] ?? ''), 'smtp.gmail.com') !== false
        && (trim((string)($sendmailConfig['auth_username'] ?? '')) === ''
            || trim((string)($sendmailConfig['auth_password'] ?? '')) === '')) {
        respond(503, ['success' => false, 'message' => 'The Gmail SMTP account is not configured in Laragon yet. Add the account and Gmail App Password to sendmail.ini, then try again.']);
    }
}
$subject = 'Sheikh Huzaifa Portfolio | New Contact Inquiry';
$safeName = str_replace(["\r", "\n"], '', $name);
$body = "New message from your portfolio contact form\n\nName: {$name}\nEmail: {$email}\nPhone/WhatsApp: " . ($phone ?: 'Not provided') . "\nSelected package: {$package}\n\nProject details:\n{$message}\n\nReply directly to this email to contact {$name}.";
$headers = [
    'From' => 'Sheikh Huzaifa Portfolio <' . $sender . '>',
    'Reply-To' => $safeName . ' <' . $email . '>',
    'Content-Type' => 'text/plain; charset=UTF-8',
];

if (!mail($recipient, $subject, $body, $headers, '-f' . $sender)) {
    error_log('Portfolio contact message could not be handed to the configured mail transport.');
    respond(503, ['success' => false, 'message' => 'Email delivery is not available right now. Please use WhatsApp instead.']);
}

$thankYouSubject = 'Thank you for contacting Sheikh Huzaifa | Portfolio';
$thankYouBody = "Hi {$name},\n\nThank you for contacting Sheikh Huzaifa through the portfolio website. I have received your project inquiry and will get back to you as soon as possible.\n\nYour selected package: {$package}\n\nRegards,\nSheikh Huzaifa\nWeb Developer & Web Designer";
$clientThankYouSent = mail($email, $thankYouSubject, $thankYouBody, [
    'From' => 'Sheikh Huzaifa Portfolio <' . $sender . '>',
    'Reply-To' => $recipient,
    'Content-Type' => 'text/plain; charset=UTF-8',
], '-f' . $sender);
if (!$clientThankYouSent) error_log('Portfolio client thank-you email could not be sent.');

$whatsappSummary = "Sheikh Huzaifa Portfolio - New contact\nName: {$name}\nEmail: {$email}\nPhone: " . ($phone ?: 'Not provided') . "\nPackage: {$package}\nMessage: {$message}";
$whatsappNotified = sendWhatsAppTemplate($whatsappSummary);
respond(200, ['success' => true, 'clientThankYouSent' => $clientThankYouSent, 'whatsappNotified' => $whatsappNotified]);
