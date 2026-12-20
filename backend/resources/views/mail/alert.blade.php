<!doctype html>
<html lang="{{ app()->getLocale() }}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>{{ $heading }}</title>
  <style>
    @media (prefers-color-scheme: dark) {
      .o-bg { background:#07090E !important; }
      .o-card { background:#151922 !important; border-color:#262B36 !important; }
      .o-text { color:#F2F4F8 !important; }
      .o-muted { color:#98A1AF !important; }
      .o-line { border-color:#262B36 !important; }
      .o-accent { color:#9DB0FF !important; }
      .o-btn { background:#3D5BF0 !important; }
    }
    @media (max-width: 600px) {
      .o-pad { padding:24px 20px !important; }
    }
  </style>
</head>
<body class="o-bg" style="margin:0;padding:0;background:#EEF1F6;font-family:Inter,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#0B0F19;-webkit-text-size-adjust:100%">
  @if ($intro)
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">{{ $intro }}</div>
  @endif
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="o-bg" style="background:#EEF1F6">
    <tr>
      <td align="center" style="padding:32px 12px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
          <tr>
            <td style="padding:0 4px 16px">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:10px">
                    <img src="{{ $appUrl }}/pwa-192.png" width="32" height="32" alt="" style="display:block;border:0;border-radius:8px">
                  </td>
                  <td class="o-text" style="vertical-align:middle;font-size:17px;font-weight:700;letter-spacing:-0.2px;color:#0B0F19">Orbital</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="o-card o-pad" style="background:#FFFFFF;border:1px solid #E1E5EC;border-radius:18px;padding:32px">
              @if ($eyebrow)
                <p class="o-accent" style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#2346D6">{{ $eyebrow }}</p>
              @endif
              <h1 class="o-text" style="margin:0;font-size:22px;line-height:1.3;font-weight:700;letter-spacing:-0.3px;color:#0B0F19">{{ $heading }}</h1>
              @if ($intro)
                <p class="o-muted" style="margin:10px 0 0;font-size:15px;line-height:1.55;color:#5B6472">{{ $intro }}</p>
              @endif

              @if ($shown !== [])
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px">
                  @foreach ($shown as $item)
                    <tr>
                      <td class="o-line" style="padding:14px 0;border-top:1px solid #E1E5EC">
                        @if ($item['url'])
                          <a href="{{ $appUrl . $item['url'] }}" class="o-text" style="color:#0B0F19;font-size:15px;font-weight:600;line-height:1.4;text-decoration:none">{{ $item['title'] }}</a>
                        @else
                          <span class="o-text" style="color:#0B0F19;font-size:15px;font-weight:600;line-height:1.4">{{ $item['title'] }}</span>
                        @endif
                        @if (! empty($item['meta']))
                          <div class="o-muted" style="margin-top:3px;font-size:13px;line-height:1.4;color:#5B6472">{{ $item['meta'] }}</div>
                        @endif
                      </td>
                      @if ($item['url'])
                        <td class="o-line" width="24" align="right" style="padding:14px 0;border-top:1px solid #E1E5EC;vertical-align:middle">
                          <a href="{{ $appUrl . $item['url'] }}" class="o-muted" style="color:#5B6472;font-size:18px;text-decoration:none">&rsaquo;</a>
                        </td>
                      @endif
                    </tr>
                  @endforeach
                  @if ($hidden > 0)
                    <tr>
                      <td colspan="2" class="o-muted o-line" style="padding:14px 0 0;border-top:1px solid #E1E5EC;font-size:13px;color:#5B6472">{{ trans_choice('notifications.email.more', $hidden, ['count' => $hidden]) }}</td>
                    </tr>
                  @endif
                </table>
              @endif

              @if ($actionUrl)
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px">
                  <tr>
                    <td class="o-btn" style="background:#2346D6;border-radius:12px">
                      <a href="{{ $appUrl . $actionUrl }}" style="display:inline-block;padding:13px 22px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none">{{ $buttonLabel }}</a>
                    </td>
                  </tr>
                </table>
              @endif
            </td>
          </tr>
          <tr>
            <td class="o-muted" style="padding:20px 4px 0;font-size:12px;line-height:1.6;color:#5B6472">
              {{ trans('notifications.email.footer') }}
              <a href="{{ $appUrl }}/impostazioni/notifiche" class="o-accent" style="color:#2346D6;text-decoration:none">{{ trans('notifications.email.manage') }}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
