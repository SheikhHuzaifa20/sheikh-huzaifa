<?php declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function loadSmtpConfig(): array
{
    $sendmailCommand = trim((string) ini_get('sendmail_path'), " \t\n\r\0\v\"'");
    $iniPath = $sendmailCommand !== '' ? dirname($sendmailCommand) . DIRECTORY_SEPARATOR . 'sendmail.ini' : '';
    $ini = $iniPath !== '' && is_file($iniPath) ? (@parse_ini_file($iniPath, false, INI_SCANNER_RAW) ?: []) : [];
    return [
        'host' => getenv('SMTP_HOST') ?: ($ini['smtp_server'] ?? 'smtp.gmail.com'),
        'port' => (int) (getenv('SMTP_PORT') ?: ($ini['smtp_port'] ?? 465)),
        'encryption' => strtolower((string) (getenv('SMTP_ENCRYPTION') ?: ($ini['smtp_ssl'] ?? 'ssl'))),
        'username' => getenv('SMTP_USER') ?: ($ini['auth_username'] ?? 'sheikh.developer77@gmail.com'),
        'password' => preg_replace('/\s+/', '', (string) (getenv('SMTP_PASS') ?: ($ini['auth_password'] ?? ''))),
    ];
}

function smtpRead($socket, array $expectedCodes): bool
{
    $reply = '';
    while (($line = fgets($socket, 515)) !== false) {
        $reply = $line;
        if (strlen($line) >= 4 && $line[3] === ' ')
            break;
    }
    $code = (int) substr($reply, 0, 3);
    if (!in_array($code, $expectedCodes, true)) {
        error_log('Portfolio Gmail SMTP returned response code ' . $code . '.');
        return false;
    }
    return true;
}

function smtpCommand($socket, string $command, array $expectedCodes): bool
{
    if (fwrite($socket, $command . "\r\n") === false)
        return false;
    return smtpRead($socket, $expectedCodes);
}

function sendSmtpHtml(array $smtp, string $to, string $replyTo, string $subject, string $html, string $fromName): bool
{
    if ($smtp['host'] === '' || $smtp['username'] === '' || $smtp['password'] === '' || $smtp['port'] < 1) {
        error_log('Portfolio Gmail SMTP is missing required settings.');
        return false;
    }
    $scheme = in_array($smtp['encryption'], ['ssl', 'smtps'], true) ? 'ssl://' : 'tcp://';
    $errno = 0;
    $error = '';
    $socket = @stream_socket_client($scheme . $smtp['host'] . ':' . $smtp['port'], $errno, $error, 12, STREAM_CLIENT_CONNECT);
    if (!$socket) {
        error_log('Portfolio Gmail SMTP connection failed with socket error ' . $errno . '.');
        return false;
    }
    stream_set_timeout($socket, 12);
    $ok = smtpRead($socket, [220]) &&
        smtpCommand($socket, 'EHLO localhost', [250]) &&
        smtpCommand($socket, 'AUTH LOGIN', [334]) &&
        smtpCommand($socket, base64_encode($smtp['username']), [334]) &&
        smtpCommand($socket, base64_encode($smtp['password']), [235]) &&
        smtpCommand($socket, 'MAIL FROM:<' . $smtp['username'] . '>', [250]) &&
        smtpCommand($socket, 'RCPT TO:<' . $to . '>', [250, 251]) &&
        smtpCommand($socket, 'DATA', [354]);
    if (!$ok) {
        fclose($socket);
        return false;
    }

    $encodedFrom = mb_encode_mimeheader($fromName, 'UTF-8');
    $encodedSubject = mb_encode_mimeheader($subject, 'UTF-8');
    $replyName = mb_encode_mimeheader('Sheikh Huzaifa Portfolio', 'UTF-8');
    $headers = [
        'Date: ' . date(DATE_RFC2822),
        'From: ' . $encodedFrom . ' <' . $smtp['username'] . '>',
        'To: <' . $to . '>',
        'Reply-To: ' . $replyName . ' <' . $replyTo . '>',
        'Subject: ' . $encodedSubject,
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
    ];
    $message = implode("\r\n", $headers) . "\r\n\r\n" . chunk_split(base64_encode($html), 76, "\r\n");
    $message = preg_replace('/(^|\r\n)\./', '$1..', $message);
    $sent = fwrite($socket, $message . ".\r\n") !== false && smtpRead($socket, [250]);
    if ($sent)
        smtpCommand($socket, 'QUIT', [221]);
    fclose($socket);
    return $sent;
}

function sendWhatsAppTemplate(string $text): bool
{
    // Optional: requires an approved Meta WhatsApp Cloud API template with one {{1}} body variable.
    $token = getenv('WHATSAPP_CLOUD_TOKEN') ?: '';
    $phoneId = getenv('WHATSAPP_PHONE_NUMBER_ID') ?: '';
    $template = getenv('WHATSAPP_TEMPLATE_NAME') ?: '';
    if ($token === '' || $phoneId === '' || $template === '' || !function_exists('curl_init'))
        return false;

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
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    if ($response === false)
        error_log('Portfolio WhatsApp notification failed: ' . curl_error($ch));
    curl_close($ch);
    if ($status < 200 || $status >= 300)
        error_log('Portfolio WhatsApp notification returned HTTP ' . $status);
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
    static fn($time) => is_int($time) && $now - $time < 60
));
if (count($_SESSION['sh_contact_times']) >= 3) {
    respond(429, ['success' => false, 'message' => 'Please wait a minute before sending another message.']);
}

$input = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($input))
    respond(400, ['success' => false, 'message' => 'Invalid request.']);
if (trim((string) ($input['contact_middle_name_8f1d'] ?? '')) !== '') {
    respond(400, ['success' => false, 'message' => 'Please reload the contact form and try again.']);
}

$name = trim((string) ($input['name'] ?? ''));
$email = trim((string) ($input['email'] ?? ''));
$phone = trim((string) ($input['phone'] ?? ''));
$package = trim((string) ($input['package'] ?? ''));
$message = trim((string) ($input['message'] ?? ''));
$allowedPackages = ['Basic', 'Standard', 'Premium', 'Custom'];
if (mb_strlen($name) < 2 || mb_strlen($name) > 100)
    respond(422, ['success' => false, 'message' => 'Enter a name between 2 and 100 characters.']);
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 254)
    respond(422, ['success' => false, 'message' => 'Enter a valid email address.']);
if (mb_strlen($phone) > 40)
    respond(422, ['success' => false, 'message' => 'Phone number is too long.']);
if (!in_array($package, $allowedPackages, true))
    respond(422, ['success' => false, 'message' => 'Choose a valid package.']);
if (mb_strlen($message) < 10 || mb_strlen($message) > 1200)
    respond(422, ['success' => false, 'message' => 'Project details must be between 10 and 1200 characters.']);

$_SESSION['sh_contact_times'][] = $now;
$recipient = 'sheikh.developer77@gmail.com';
$adminRecipients = ['lfsm.sheikhhuzaifa122@gmail.com', 'sheikh.developer77@gmail.com'];
$smtpConfig = loadSmtpConfig();
if ($smtpConfig['username'] === '' || $smtpConfig['password'] === '') {
    respond(503, ['success' => false, 'message' => 'Gmail SMTP is not configured. Set SMTP_USER and SMTP_PASS in the server environment.']);
}
$subject = 'Sheikh Huzaifa Portfolio | Web Developer - New Contact Inquiry';
$e = static fn(string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$messageHtml = nl2br($e($message), false);
$ownerHtml = '<!doctype html><html><body style="margin:0;padding:24px;background:#f2f4f3;font-family:Arial,sans-serif;color:#171a18">'
    . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="600" style="max-width:600px;width:100%;background:#fff;border:1px solid #e1e7e3;border-radius:12px;overflow:hidden">'
    . '<tr><td style="padding:24px 28px;background:#101412;border-bottom:4px solid #5cc184;color:#fff;font-size:14px;font-weight:bold;letter-spacing:1px">SHEIKH HUZAIFA · WEB DEVELOPER</td></tr>'
    . '<tr><td style="padding:28px"><p style="margin:0;color:#287346;font-size:11px;font-weight:bold;letter-spacing:1px">NEW PROJECT INQUIRY</p><h1 style="font-size:24px;margin:10px 0 20px">Contact form details</h1>'
    . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">'
    . '<tr><td style="padding:10px;border-bottom:1px solid #e8ece9;color:#68716b">Name</td><td style="padding:10px;border-bottom:1px solid #e8ece9">' . $e($name) . '</td></tr>'
    . '<tr><td style="padding:10px;border-bottom:1px solid #e8ece9;color:#68716b">Email</td><td style="padding:10px;border-bottom:1px solid #e8ece9">' . $e($email) . '</td></tr>'
    . '<tr><td style="padding:10px;border-bottom:1px solid #e8ece9;color:#68716b">Phone / WhatsApp</td><td style="padding:10px;border-bottom:1px solid #e8ece9">' . $e($phone ?: 'Not provided') . '</td></tr>'
    . '<tr><td style="padding:10px;border-bottom:1px solid #e8ece9;color:#68716b">Package</td><td style="padding:10px;border-bottom:1px solid #e8ece9">' . $e($package) . '</td></tr></table>'
    . '<h2 style="font-size:16px;margin:24px 0 10px">Project details</h2><div style="padding:16px;background:#f5f8f6;border-left:3px solid #5cc184;line-height:1.7">' . $messageHtml . '</div>'
    . '<p style="margin-top:22px"><a style="display:inline-block;padding:12px 18px;border-radius:6px;background:#5cc184;color:#102016;text-decoration:none;font-weight:bold" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=' . rawurlencode($email) . '">Reply to ' . $e($name) . '</a></p></td></tr>'
    . '<tr><td style="padding:18px 28px;background:#f7f9f8;color:#68716b;font-size:12px">Sheikh Huzaifa Portfolio · Web Developer · ' . $e($recipient) . '</td></tr></table></td></tr></table></body></html>';
if (!sendSmtpHtml($smtpConfig, $recipient, $email, $subject, $ownerHtml, 'Sheikh Huzaifa Portfolio | Web Developer')) {
    error_log('Portfolio owner notification was not accepted by Gmail SMTP.');
    respond(503, ['success' => false, 'message' => 'Gmail could not accept the contact email. Please use WhatsApp or try again shortly.']);
}
foreach ($adminRecipients as $adminRecipient) {
    if ($adminRecipient === $recipient)
        continue;
    if (!sendSmtpHtml($smtpConfig, $adminRecipient, $email, $subject, $ownerHtml, 'Sheikh Huzaifa Portfolio | Web Developer')) {
        error_log('Portfolio secondary owner notification was not accepted by Gmail SMTP.');
        respond(503, ['success' => false, 'message' => 'Gmail could not accept the contact email. Please use WhatsApp or try again shortly.']);
    }
}

$thankYouSubject = 'Sheikh Huzaifa Portfolio | Web Developer - Thank You';
$thankYouHtml = '<!doctype html><html><body style="margin:0;padding:24px;background:#f2f4f3;font-family:Arial,sans-serif;color:#171a18">'
    . '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="600" style="max-width:600px;width:100%;background:#fff;border:1px solid #e1e7e3;border-radius:12px;overflow:hidden">'
    . '<tr><td style="padding:24px 28px;background:#101412;border-bottom:4px solid #5cc184;color:#fff;font-size:14px;font-weight:bold;letter-spacing:1px">SHEIKH HUZAIFA · WEB DEVELOPER</td></tr>'
    . '<tr><td style="padding:30px"><p style="margin:0;color:#287346;font-size:11px;font-weight:bold;letter-spacing:1px">MESSAGE RECEIVED</p><h1 style="font-size:27px;line-height:1.25;margin:10px 0 16px">Thank you, ' . $e($name) . '.</h1>'
    . '<p style="font-size:15px;line-height:1.8;color:#4f5a53">Your message has reached Sheikh Huzaifa. I’ll review your project details and reply as soon as possible, usually by email or WhatsApp.</p>'
    . '<div style="margin:22px 0;padding:16px;background:#f1f8f3;border:1px solid #d8eddf;border-radius:8px;line-height:1.7"><strong style="color:#287346">What happens next?</strong><br/>I’ll get back to you using the contact details you provided.</div>'
    . '<p style="font-size:14px;line-height:1.7;color:#566159">Regards,<br/><strong>Sheikh Huzaifa</strong><br/>Web Developer</p></td></tr>'
    . '<tr><td style="padding:18px 28px;background:#f7f9f8;color:#68716b;font-size:12px">Sheikh Huzaifa Portfolio · <a href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=' . rawurlencode($recipient) . '" style="color:#287346">' . $e($recipient) . '</a></td></tr></table></td></tr></table></body></html>';
$clientThankYouSent = sendSmtpHtml($smtpConfig, $email, $recipient, $thankYouSubject, $thankYouHtml, 'Sheikh Huzaifa Portfolio | Web Developer');
if (!$clientThankYouSent) {
    error_log('Portfolio client thank-you email could not be sent.');
    respond(503, ['success' => false, 'message' => 'Your inquiry email was accepted, but the thank-you email could not be sent. Please contact me directly if you do not receive a confirmation.']);
}

$whatsappSummary = "Sheikh Huzaifa Portfolio - New contact\nName: {$name}\nEmail: {$email}\nPhone: " . ($phone ?: 'Not provided') . "\nPackage: {$package}\nMessage: {$message}";
$whatsappNotified = sendWhatsAppTemplate($whatsappSummary);
respond(200, ['success' => true, 'clientThankYouSent' => $clientThankYouSent, 'whatsappNotified' => $whatsappNotified]);
