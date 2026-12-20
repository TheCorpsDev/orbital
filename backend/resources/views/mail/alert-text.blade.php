{!! $heading !!}
@if ($intro)

{!! $intro !!}
@endif

@foreach ($shown as $item)
- {!! $item['title'] !!}@if (! empty($item['meta'])) ({!! $item['meta'] !!})@endif

@if ($item['url'])
  {!! $appUrl . $item['url'] !!}
@endif
@endforeach
@if ($hidden > 0)
{!! trans_choice('notifications.email.more', $hidden, ['count' => $hidden]) !!}
@endif
@if ($actionUrl)

{!! $buttonLabel !!}: {!! $appUrl . $actionUrl !!}
@endif

--
{!! trans('notifications.email.footer') !!} {!! trans('notifications.email.manage') !!}: {!! $appUrl !!}/impostazioni/notifiche
