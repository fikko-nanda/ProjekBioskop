from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = 'admin', 'Pengelola'
        USER = 'user', 'User'

    role = models.CharField(
        max_length=10, 
        choices=Role.choices, 
        default=Role.USER
    )
    phone_number = models.CharField(max_length=15, blank=True, null=True)

    def __str__(self):
        return f"{self.username} ({self.role})"