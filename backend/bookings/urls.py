from django.urls import path
from .views import  (
CheckoutView, 
MidtransWebhookView, 
UserBookingHistoryView, 
AdminBookingHistoryView,
CheckStatusView,
AdminSyncSingleBookingView,
CancelBookingView,
AdminApproveBookingView,
AdminCancelBookingView,
CheckInTicketView
)

urlpatterns = [
    path('checkout/', CheckoutView.as_view(), name='checkout'),
    path('webhook/', MidtransWebhookView.as_view(), name='midtrans-webhook'),
    path('history/', UserBookingHistoryView.as_view(), name='booking-history'),
    path('admin/history/', AdminBookingHistoryView.as_view(), name='admin-history'),
    path('check-status/<str:order_id>/', CheckStatusView.as_view(), name='check-status'),
    path('admin/sync/<int:booking_id>/', AdminSyncSingleBookingView.as_view(), name='admin-sync-booking'),
    path('cancel/<str:order_id>/', CancelBookingView.as_view(), name='cancel-booking'),
    path('approve/<str:order_id>/', AdminApproveBookingView.as_view(), name='admin-approve-booking'),
    path('admin/cancel/<str:order_id>/', AdminCancelBookingView.as_view(), name='admin-cancel-booking'),
    path('check-in/', CheckInTicketView.as_view(), name='check-in-ticket'),

]