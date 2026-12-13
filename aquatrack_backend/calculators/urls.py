from django.urls import path
from .views import (
    SalinityConverterView,
    VolumeCalculatorView,
    WaterChangeCalculatorView,
    WhatIfSimulationView,
)

urlpatterns = [
    path("volume/", VolumeCalculatorView.as_view(), name="calc-volume"),
    path("water-change/", WaterChangeCalculatorView.as_view(), name="calc-water-change"),
    path("salinity/", SalinityConverterView.as_view(), name="calc-salinity"),
    path("what-if/", WhatIfSimulationView.as_view(), name="calc-what-if"),
]
