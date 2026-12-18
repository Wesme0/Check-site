'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewUser() {
    const router = useRouter();
    const [firstname, setFirstname] = useState('');
    const [lastname, setLastname] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const validateForm = () => {
        const newErrors = {};
        if (!firstname.trim() || firstname.trim().length < 2) newErrors.firstname = "Имя должно содержать не менее 2 символов.";
        if (!lastname.trim() || lastname.trim().length < 2) newErrors.lastname = "Фамилия должна содержать не менее 2 символов.";
        if (!email.trim()) newErrors.email = "Укажите адрес электронной почты";
        if (!password || password.length < 8) newErrors.password = "Пароль должен содержать не менее 8 символов";
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!validateForm()) return;
        setIsSubmitting(true);
        try {
            const response = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ firstname, lastname, email, password }),
            });
            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                const message = data.message || 'Не удалось создать аккаунт';
                setErrors({ form: message });
                return;
            }
            router.push('/login?registered=1');
        } catch {
            setErrors({ form: 'Ошибка сети' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto p-6">
            <Card>
                <CardHeader>
                    <CardTitle className="text-3xl">{"Создать аккаунт"}</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {errors.form && <p className="text-red-500 text-sm">{errors.form}</p>}
                        <div className="space-y-2">
                            <Label htmlFor="firstname">{"Имя"}</Label>
                            <Input id="firstname" value={firstname} onChange={e => setFirstname(e.target.value)} className={errors.firstname ? 'border-red-500' : ''} placeholder="Имя" />
                            {errors.firstname && <p className="text-red-500 text-sm">{errors.firstname}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="lastname">{"Фамилия"}</Label>
                            <Input id="lastname" value={lastname} onChange={e => setLastname(e.target.value)} className={errors.lastname ? 'border-red-500' : ''} placeholder="Фамилия" />
                            {errors.lastname && <p className="text-red-500 text-sm">{errors.lastname}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">{"Электронная почта"}</Label>
                            <Input type="email" id="email" value={email} onChange={e => setEmail(e.target.value)} className={errors.email ? 'border-red-500' : ''} placeholder="Электронная почта" />
                            {errors.email && <p className="text-red-500 text-sm">{errors.email}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">{"Пароль"}</Label>
                            <Input type="password" id="password" value={password} onChange={e => setPassword(e.target.value)} className={errors.password ? 'border-red-500' : ''} placeholder="Пароль" />
                            {errors.password && <p className="text-red-500 text-sm">{errors.password}</p>}
                        </div>
                        <Button type="submit" disabled={isSubmitting} className="w-full">
                            {isSubmitting ? "Создание…" : "Создать аккаунт"}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}