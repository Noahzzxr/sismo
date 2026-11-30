from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("estacoes", views.StationViewSet, basename="estacao")

urlpatterns = [
    path("", include(router.urls)),
    path("status/", views.StatusView.as_view(), name="status"),
    path("abalos/", views.AbalosView.as_view(), name="abalos"),
    path("abalos/<str:codigo>/", views.AbaloDetalheView.as_view(), name="abalo-detalhe"),
]
